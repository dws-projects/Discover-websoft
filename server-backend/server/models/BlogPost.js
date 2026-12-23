const mongoose = require("mongoose");

const blogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    date: { type: String, required: true, trim: true },
    readTime: { type: String, required: true, trim: true, maxlength: 30 },
    image: { type: String, trim: true, default: "" },
    imageAlt: { type: String, trim: true, default: "" },
    imageCaption: { type: String, trim: true, default: "" },
    imageDescription: { type: String, trim: true, default: "" },
    imageLocation: { type: String, trim: true, default: "" },
    imageLink: { type: String, trim: true, default: "" },
    excerpt: { type: String, required: true, trim: true, maxlength: 500 },
    pageTitle: { type: String, trim: true, default: "", maxlength: 180 },
    pageDescription: { type: String, trim: true, default: "", maxlength: 320 },
    paragraphs: { type: [String], default: [] },
    contentBlocks: {
      type: [{
        type: { type: String, enum: ["paragraph", "image"], required: true },
        text: { type: String, default: "" },
        imageUrl: { type: String, default: "" },
        alt: { type: String, default: "" },
        caption: { type: String, default: "" },
        description: { type: String, default: "" },
        location: { type: String, default: "" },
        link: { type: String, default: "" },
      }],
      default: [],
    },
    published: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BlogPost", blogPostSchema);
