const Quotation = require("../models/Quotation");
const ServiceTerms = require("../models/ServiceTerms");
const { sendEmail } = require("../utils/sendEmail");
const { generateQuotationPdfBuffer } = require("../utils/generateQuotationPdf");
const { getTermsPdfForService } = require("../utils/termsPdfLookup");
const { rasterizePdfToImageOnly } = require("../utils/rasterizePdf");
const { mergePdfBuffers } = require("../utils/mergePdfs");
const {
  customerQuotationEmail,
  adminQuotationEmail,
} = require("../utils/emailTemplates");

function buildActor(req) {
  return {
    actorId: req.admin?.id ? String(req.admin.id) : "",
    actorName: req.admin?.name || "Primary Admin",
    actorEmail: req.admin?.email || "",
    actorRole: req.admin?.isSuperAdmin ? "super_admin" : "sub_admin",
  };
}

// POST /api/quotations  -- public (works for logged-in users AND guests)
// If the request has a valid Authorization header, req.user is optionally
// attached upstream by an "attachUserIfPresent" style check -- but to keep
// this route genuinely public (guests must be able to submit quotes),
// the user link is optional and only set if req.user exists.
async function createQuotation(req, res) {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      serviceSlug,
      subServiceSlug,
      subSubServiceSlug,
      planSlug,
      planName,
      quotationType,
      planPrice,
      details,
      subtotal,
      cgst,
      sgst,
      igst,
      grandTotal,
    } = req.body;

    // An authenticated account is the source of truth for its registered
    // contact details; never let a stale or edited client field redirect mail.
    const resolvedCustomerName = req.user?.name || customerName;
    const resolvedCustomerPhone = req.user?.phone || customerPhone;
    const resolvedCustomerEmail = req.user?.email || customerEmail;

    if (!serviceSlug || !planSlug) {
      return res
        .status(400)
        .json({ message: "serviceSlug and planSlug are required" });
    }

    const quotation = await Quotation.create({
      user: req.user ? req.user._id : undefined,
      source: "user",
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      customerEmail: resolvedCustomerEmail,
      serviceSlug,
      subServiceSlug,
      subSubServiceSlug,
      planSlug,
      planName,
      quotationType,
      planPrice,
      details,
      subtotal,
      cgst,
      sgst,
      igst,
      grandTotal,
    });

    // Wait for emails before responding so serverless runtimes (e.g. Vercel)
    // do not freeze the function before both customer and admin emails send.
    let customerEmailSent = false;
    let adminEmailSent = false;
    try {
      const emailStatus = await sendQuotationEmails({
        quotation,
        customerName: quotation.customerName,
        customerEmail: quotation.customerEmail,
        planName: quotation.planName,
      });
      customerEmailSent = emailStatus.customerEmailSent;
      adminEmailSent = emailStatus.adminEmailSent;
      if (customerEmailSent) {
        await Quotation.findByIdAndUpdate(quotation._id, { autoEmailSent: true });
      }
      console.log("Quotation email process completed:", emailStatus);
    } catch (emailError) {
      console.error(
        "Quotation saved but email delivery failed:",
        emailError
      );
    }

    res.status(201).json({
      quotation,
      customerEmailSent,
      adminEmailSent,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not save quotation", error: err.message });
  }
}

// Sends a confirmation email to the customer (if they gave an email
// address, with their quotation + terms & conditions attached as PDFs)
// and a lead-notification email to the admin inbox. Runs in the
// background -- callers don't (and shouldn't) await this.
//
// Shared by two callers: the automatic email fired the moment a
// customer submits a quote request (createQuotation, no note yet), and
// the admin's manual "Send to Customer" action from the dashboard
// (sendQuotationToCustomer, which can include an adminNote -- e.g. a
// summary of a call -- and skips the admin-notification email since
// the admin is the one sending it).
async function tryRasterizePdf(pdfBuffer, label) {
  try {
    return await rasterizePdfToImageOnly(pdfBuffer);
  } catch (err) {
    console.warn(`Rasterization unavailable for ${label}, falling back to original PDF:`, err.message);
    return pdfBuffer;
  }
}

async function buildCombinedQuotationPdf(quotation) {
  const generatedQuotationPdf = await generateQuotationPdfBuffer(quotation);
  let termsBuffer = null;
  if (quotation.serviceSlug) {
    const customTerms = await ServiceTerms.findOne({ serviceSlug: quotation.serviceSlug }).lean();
    if (customTerms?.pdfBase64) {
      termsBuffer = Buffer.from(customTerms.pdfBase64, "base64");
    }
  }
  if (!termsBuffer) {
    const termsFile = getTermsPdfForService(quotation.serviceSlug);
    if (!termsFile) {
      console.warn(
        `No Terms & Conditions PDF found for service "${quotation.serviceSlug}" -- using quotation PDF only.`
      );
    }
    termsBuffer = termsFile?.content || null;
  }
  const combined = await mergePdfBuffers([
    generatedQuotationPdf,
    termsBuffer,
  ]);
  return tryRasterizePdf(combined, "combined quotation + T&C PDF");
}

async function sendQuotationEmails({
  quotation,
  customerName,
  customerEmail,
  planName,
  adminNote,
  notifyAdmin = true,
}) {
  const displayName = customerName || "there";
  const displayPlan = planName || quotation.planSlug;

  const combinedPdf = await buildCombinedQuotationPdf(quotation);
  const attachments = combinedPdf
    ? [
        {
          filename: `quotation-${quotation._id}.pdf`,
          content: combinedPdf,
        },
      ]
    : [];

  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
  const [customerEmailSent, adminEmailSent] = await Promise.all([
    customerEmail
      ? sendEmail({
          to: customerEmail,
          subject: "We received your quote request | Discover Websoft",
          html: customerQuotationEmail({
            displayName,
            displayPlan,
            serviceName: quotation.serviceSlug.replace(/-/g, " "),
            quotationType: quotation.quotationType,
            details: quotation.details,
            subtotal: quotation.subtotal,
            cgst: quotation.cgst,
            sgst: quotation.sgst,
            igst: quotation.igst,
            grandTotal: quotation.grandTotal,
            planPrice: quotation.planPrice,
            adminNote,
          }),
          attachments,
        })
      : Promise.resolve(false),
    notifyAdmin && adminEmail
      ? sendEmail({
          to: adminEmail,
          subject: `New quote request: ${displayPlan}`,
          html: adminQuotationEmail({
            customerName,
            customerPhone: quotation.customerPhone,
            customerEmail,
            serviceSlug: quotation.serviceSlug,
            displayPlan,
            quotationType: quotation.quotationType,
            planPrice: quotation.planPrice,
            cgst: quotation.cgst,
            sgst: quotation.sgst,
            igst: quotation.igst,
            grandTotal: quotation.grandTotal,
            quotationId: quotation._id,
          }),
          attachments,
        })
      : Promise.resolve(false),
  ]);
  return { customerEmailSent, adminEmailSent };
}

// GET /api/quotations  (admin only) -- list all, most recent first
async function listQuotations(req, res) {
  try {
    const quotations = await Quotation.find()
      .sort({ createdAt: -1 })
      .populate("user", "name email phone");

    res.json({ quotations });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not fetch quotations", error: err.message });
  }
}

// GET /api/quotations/:id  (admin only)
async function getQuotation(req, res) {
  try {
    const quotation = await Quotation.findById(req.params.id).populate(
      "user",
      "name email phone"
    );

    if (!quotation) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    res.json({ quotation });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not fetch quotation", error: err.message });
  }
}

// PATCH /api/quotations/:id/status  (admin only) -- body: { status }
async function updateQuotationStatus(req, res) {
  try {
    const { status } = req.body;
    const allowed = ["pending", "contacted", "converted", "closed"];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const actor = buildActor(req);
    const quotation = await Quotation.findByIdAndUpdate(
      req.params.id,
      {
        status,
        $push: {
          activityLogs: {
            action: "status_updated",
            ...actor,
            note: status,
            at: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!quotation) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    res.json({ quotation });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not update quotation", error: err.message });
  }
}

// GET /api/quotations/:id/pdf  (admin only) -- streams a downloadable PDF
async function downloadQuotationPdf(req, res) {
  try {
    const quotation = await Quotation.findById(req.params.id).populate(
      "user",
      "name email phone"
    );

    if (!quotation) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    const combinedPdf = await buildCombinedQuotationPdf(quotation);
    const actor = buildActor(req);
    await Quotation.findByIdAndUpdate(quotation._id, {
      $inc: { adminPdfDownloadCount: 1 },
      $push: {
        activityLogs: {
          action: "pdf_downloaded",
          ...actor,
          recipientName: quotation.user?.name || quotation.customerName || "",
          recipientEmail: quotation.user?.email || quotation.customerEmail || "",
          at: new Date(),
        },
      },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="quotation-${quotation._id}.pdf"`
    );
    res.setHeader("Content-Length", combinedPdf.length);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(combinedPdf);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not generate PDF", error: err.message });
  }
}

// POST /api/quotations/:id/send  (admin only) -- body: { adminNote }
// Manually (re)sends the quotation + terms & conditions to the customer,
// with an optional note attached (e.g. a summary of a call or in-person
// discussion). The note is saved on the quotation so it's visible next
// time this record is opened, and included in the PDF/email sent here.
async function sendQuotationToCustomer(req, res) {
  try {
    const { adminNote } = req.body;

    const quotation = await Quotation.findById(req.params.id).populate(
      "user",
      "name email phone"
    );

    if (!quotation) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    const customerEmail = quotation.user?.email || quotation.customerEmail;
    if (!customerEmail) {
      return res.status(400).json({
        message: "This quotation has no customer email on file to send to.",
      });
    }

    if (adminNote !== undefined) {
      quotation.adminNote = adminNote;
    }
    quotation.lastSentAt = new Date();
    await quotation.save();

    // Awaited here (unlike the automatic send on submission) so the
    // admin dashboard can show success/failure for this specific click,
    // rather than firing and forgetting.
    const emailStatus = await sendQuotationEmails({
      quotation,
      customerName: quotation.user?.name || quotation.customerName,
      customerEmail,
      planName: quotation.planName,
      adminNote: quotation.adminNote,
      notifyAdmin: false,
    });

    if (!emailStatus.customerEmailSent) {
      return res.status(502).json({
        message: "Quotation saved, but the email could not be delivered. Check the SMTP configuration and server logs.",
        quotation,
        customerEmailSent: false,
      });
    }
    const actor = buildActor(req);
    quotation.adminEmailCount = (quotation.adminEmailCount || 0) + 1;
    quotation.activityLogs = quotation.activityLogs || [];
    quotation.activityLogs.push({
      action: "emailed",
      ...actor,
      recipientName: quotation.user?.name || quotation.customerName || "",
      recipientEmail: customerEmail,
      note: quotation.adminNote || undefined,
      at: new Date(),
    });
    await quotation.save();
    res.json({ quotation, ...emailStatus });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not send quotation", error: err.message });
  }
}

// POST /api/quotations/admin  (admin only)
// Allows the admin to create a quick or customised quotation for any customer
// and optionally email it (with PDF + T&C + adminNote) immediately.
async function createAdminQuotation(req, res) {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      serviceSlug,
      subServiceSlug,
      subSubServiceSlug,
      planSlug,
      planName,
      quotationType = "quick_quote",
      planPrice,
      details,
      subtotal,
      cgst,
      sgst,
      igst,
      grandTotal,
      adminNote,
      sendEmail: shouldSendEmail = false,
    } = req.body;

    if (!serviceSlug || !planSlug) {
      return res.status(400).json({ message: "Service and plan are required" });
    }

    if (shouldSendEmail && !customerEmail) {
      return res.status(400).json({
        message: "Customer email is required to send the quotation.",
      });
    }

    const actor = buildActor(req);
    const quotation = await Quotation.create({
      source: "admin",
      createdBy: actor,
      customerName,
      customerPhone,
      customerEmail,
      serviceSlug,
      subServiceSlug,
      subSubServiceSlug,
      planSlug,
      planName,
      quotationType,
      planPrice,
      details,
      subtotal,
      cgst,
      sgst,
      igst,
      grandTotal,
      adminNote: adminNote?.trim() || undefined,
      lastSentAt: shouldSendEmail ? new Date() : undefined,
      adminEmailCount: 0,
      activityLogs: [
        {
          action: "created",
          ...actor,
          recipientName: customerName || "",
          recipientEmail: customerEmail || "",
          at: new Date(),
        },
      ],
    });

    if (!shouldSendEmail) {
      return res.status(201).json({ quotation, customerEmailSent: false });
    }

    const emailStatus = await sendQuotationEmails({
      quotation,
      customerName: quotation.customerName,
      customerEmail: quotation.customerEmail,
      planName: quotation.planName,
      adminNote: quotation.adminNote,
      notifyAdmin: false,
    });

    if (!emailStatus.customerEmailSent) {
      return res.status(502).json({
        message:
          "Quotation saved, but the email could not be delivered. Check the SMTP configuration and server logs.",
        quotation,
        customerEmailSent: false,
      });
    }

    quotation.adminEmailCount = 1;
    quotation.activityLogs.push({
      action: "emailed",
      ...actor,
      recipientName: quotation.customerName || "",
      recipientEmail: quotation.customerEmail || "",
      note: quotation.adminNote || undefined,
      at: new Date(),
    });
    await quotation.save();

    res.status(201).json({ quotation, ...emailStatus });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not create quotation", error: err.message });
  }
}

// GET /api/quotations/:id/user-pdf -- public (increments user self-download counter)
async function downloadUserQuotationPdf(req, res) {
  try {
    const quotation = await Quotation.findById(req.params.id).populate(
      "user",
      "name email phone"
    );

    if (!quotation) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    const combinedPdf = await buildCombinedQuotationPdf(quotation);
    await Quotation.findByIdAndUpdate(quotation._id, {
      $inc: { userPdfDownloadCount: 1 },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="quotation-${quotation._id}.pdf"`
    );
    res.setHeader("Content-Length", combinedPdf.length);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(combinedPdf);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not generate PDF", error: err.message });
  }
}

// GET /api/quotations/reports?days=30 (admin only)
async function getQuotationReports(req, res) {
  try {
    const daysParam = String(req.query.days || "30").toLowerCase();
    const filter = {};
    if (daysParam !== "all") {
      const days = Math.max(1, Number(daysParam) || 30);
      const since = new Date();
      since.setDate(since.getDate() - days);
      filter.createdAt = { $gte: since };
    }

    const quotations = await Quotation.find(filter)
      .select(
        "serviceSlug planSlug planName quotationType status grandTotal planPrice subtotal source autoEmailSent adminEmailCount adminPdfDownloadCount userPdfDownloadCount lastSentAt customerName customerPhone customerEmail createdBy activityLogs createdAt"
      )
      .lean();

    let adminCreatedCount = 0;
    let userSubmittedCount = 0;
    let adminEmailsSent = 0;
    let autoEmailsSent = 0;
    let adminPdfDownloads = 0;
    let userPdfDownloads = 0;
    let quickQuotesCount = 0;
    let customQuotesCount = 0;
    let totalQuotedValue = 0;
    let convertedValue = 0;

    const statusBreakdown = {
      pending: 0,
      contacted: 0,
      converted: 0,
      closed: 0,
    };
    const serviceMap = new Map();
    const dailyMap = new Map();
    const actorMap = new Map();
    const recentActivity = [];

    for (const q of quotations) {
      const isAdminCreated = q.source === "admin";
      if (isAdminCreated) adminCreatedCount++;
      else userSubmittedCount++;

      const emailCount =
        typeof q.adminEmailCount === "number"
          ? q.adminEmailCount
          : q.lastSentAt
          ? 1
          : 0;
      adminEmailsSent += emailCount;

      const isAutoEmailed =
        q.autoEmailSent === true ||
        (!isAdminCreated && Boolean(q.customerEmail) && q.autoEmailSent === undefined);
      if (isAutoEmailed) autoEmailsSent++;

      const admPdf = Number(q.adminPdfDownloadCount) || 0;
      const usrPdf = Number(q.userPdfDownloadCount) || 0;
      adminPdfDownloads += admPdf;
      userPdfDownloads += usrPdf;

      if (q.quotationType === "quick_quote") quickQuotesCount++;
      else customQuotesCount++;

      const value = Number(q.grandTotal ?? q.subtotal ?? q.planPrice ?? 0) || 0;
      totalQuotedValue += value;

      if (q.status && Object.prototype.hasOwnProperty.call(statusBreakdown, q.status)) {
        statusBreakdown[q.status]++;
      }
      if (q.status === "converted") {
        convertedValue += value;
      }

      const svcKey = q.serviceSlug || "unknown";
      const svcEntry = serviceMap.get(svcKey) || {
        serviceSlug: svcKey,
        count: 0,
        adminEmailsSent: 0,
        autoEmailsSent: 0,
        adminPdfDownloads: 0,
        userPdfDownloads: 0,
        totalValue: 0,
      };
      svcEntry.count += 1;
      svcEntry.adminEmailsSent += emailCount;
      svcEntry.autoEmailsSent += isAutoEmailed ? 1 : 0;
      svcEntry.adminPdfDownloads += admPdf;
      svcEntry.userPdfDownloads += usrPdf;
      svcEntry.totalValue += value;
      serviceMap.set(svcKey, svcEntry);

      if (q.createdAt) {
        const dayKey = new Date(q.createdAt).toISOString().slice(0, 10);
        const dayEntry = dailyMap.get(dayKey) || {
          date: dayKey,
          total: 0,
          emailed: 0,
          downloaded: 0,
        };
        dayEntry.total += 1;
        dayEntry.emailed += emailCount + (isAutoEmailed ? 1 : 0);
        dayEntry.downloaded += admPdf + usrPdf;
        dailyMap.set(dayKey, dayEntry);
      }

      if (Array.isArray(q.activityLogs)) {
        for (const log of q.activityLogs) {
          const actorKey = log.actorEmail || log.actorId || log.actorName || "primary";
          const entry = actorMap.get(actorKey) || {
            actorId: log.actorId || "",
            actorName: log.actorName || "Primary Admin",
            actorEmail: log.actorEmail || "",
            actorRole: log.actorRole || "super_admin",
            createdCount: 0,
            emailedCount: 0,
            pdfDownloadedCount: 0,
            statusUpdatedCount: 0,
          };
          if (log.action === "created") entry.createdCount += 1;
          if (log.action === "emailed") entry.emailedCount += 1;
          if (log.action === "pdf_downloaded") entry.pdfDownloadedCount += 1;
          if (log.action === "status_updated") entry.statusUpdatedCount += 1;
          actorMap.set(actorKey, entry);

          recentActivity.push({
            quotationId: q._id,
            action: log.action,
            actorName: log.actorName || "Primary Admin",
            actorEmail: log.actorEmail || "",
            actorRole: log.actorRole || "super_admin",
            recipientName: log.recipientName || q.customerName || "-",
            recipientEmail: log.recipientEmail || q.customerEmail || "-",
            recipientPhone: q.customerPhone || "",
            serviceSlug: q.serviceSlug,
            planName: q.planName || q.planSlug,
            amount: value,
            note: log.note || "",
            at: log.at || q.createdAt,
          });
        }
      }
    }

    const topServices = Array.from(serviceMap.values()).sort(
      (a, b) => b.count - a.count
    );
    const dailyTrend = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
    const actorActivity = Array.from(actorMap.values()).sort(
      (a, b) =>
        b.emailedCount + b.createdCount + b.pdfDownloadedCount -
        (a.emailedCount + a.createdCount + a.pdfDownloadedCount)
    );
    recentActivity.sort((a, b) => new Date(b.at) - new Date(a.at));

    res.json({
      summary: {
        totalQuotations: quotations.length,
        adminCreatedCount,
        userSubmittedCount,
        adminEmailsSent,
        autoEmailsSent,
        totalEmailsSent: adminEmailsSent + autoEmailsSent,
        adminPdfDownloads,
        userPdfDownloads,
        totalPdfDownloads: adminPdfDownloads + userPdfDownloads,
        quickQuotesCount,
        customQuotesCount,
        totalQuotedValue,
        convertedValue,
      },
      statusBreakdown,
      topServices,
      dailyTrend,
      actorActivity,
      recentActivity: recentActivity.slice(0, 60),
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Could not generate reports", error: err.message });
  }
}

module.exports = {
  createQuotation,
  createAdminQuotation,
  listQuotations,
  getQuotation,
  updateQuotationStatus,
  downloadQuotationPdf,
  downloadUserQuotationPdf,
  sendQuotationToCustomer,
  getQuotationReports,
};
