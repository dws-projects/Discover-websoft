import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft, HiOutlineClock } from "react-icons/hi";
import { initialBlogPosts } from "../data/blogPosts";
import { fetchPublishedBlogPost } from "../api/content";

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(() => initialBlogPosts.find((item) => item.slug === slug) || null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setNotFound(false);
    setPost(initialBlogPosts.find((item) => item.slug === slug) || null);
    fetchPublishedBlogPost(slug)
      .then(({ post: livePost, managed }) => {
        if (!active) return;
        const fallback = initialBlogPosts.find((item) => item.slug === slug);
        setPost(livePost || (!managed ? fallback : null));
        setNotFound(!(livePost || (!managed && fallback)));
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404 && error.response?.data?.managed) {
          setPost(null);
          setNotFound(true);
          return;
        }
        const fallback = initialBlogPosts.find((item) => item.slug === slug) || null;
        setPost(fallback);
        setNotFound(!fallback);
      });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!post) return undefined;
    const previousTitle = document.title;
    const title = post.pageTitle || `${post.title} | Discover Websoft`;
    document.title = title;

    const cleanups = [];
    const setMeta = (attrName, attrValue, content) => {
      let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      const created = !el;
      const prev = el?.content || "";
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.content = content;
      cleanups.push(() => {
        if (created) el.remove();
        else el.content = prev;
      });
    };

    const description = post.pageDescription || post.excerpt || "";
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    if (post.image) setMeta("property", "og:image", post.image);
    if (post.imageLocation) setMeta("name", "geo.placename", post.imageLocation);

    return () => {
      document.title = previousTitle;
      cleanups.forEach((fn) => fn());
    };
  }, [post]);

  if (notFound) {
    return <main className="min-h-[60vh] bg-[#FDF6E8] px-5 py-20 text-center"><h1 className="text-3xl font-bold">Article not found</h1><Link to="/blog" className="mt-5 inline-block font-semibold text-[#A66A0A]">Back to blog</Link></main>;
  }
  if (!post) return <main className="min-h-[60vh] bg-[#FDF6E8] px-5 py-20 text-center">Loading article…</main>;

  return (
    <main className="min-h-screen bg-[#FDF6E8] px-5 py-10 text-[#202020] sm:py-16">
      <article className="mx-auto max-w-[900px] overflow-hidden rounded-[24px] border border-[#EFD194] bg-white shadow-[0_12px_32px_rgba(69,48,13,.1)]">
        {post.image && <ArticleImage image={{ src: post.image, alt: post.imageAlt, caption: post.imageCaption, description: post.imageDescription, location: post.imageLocation, link: post.imageLink }} cover />}
        <div className="p-6 sm:p-10 lg:p-14">
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-bold text-[#A66A0A]"><HiArrowLeft />All articles</Link>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-[#754A08]">
            <span className="rounded-full bg-[#FFF0CF] px-3 py-1.5">{post.category}</span>
            <span>{post.date}</span>
            <span className="inline-flex items-center gap-1"><HiOutlineClock />{post.readTime}</span>
          </div>
          <h1 className="mt-5 text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-tight">{post.title}</h1>
          <p className="mt-5 text-lg font-semibold leading-relaxed text-[#4A4030]">{post.excerpt}</p>
          <div className="mt-8 space-y-6 text-base leading-8 text-[#292929] sm:text-lg">
            {post.contentBlocks?.length
              ? post.contentBlocks.map((block, index) => block.type === "image"
                ? <ArticleImage key={`${post.slug}-image-${index}`} image={{ src: block.imageUrl, alt: block.alt, caption: block.caption, description: block.description, location: block.location, link: block.link }} />
                : <p key={`${post.slug}-text-${index}`}>{block.text}</p>)
              : (post.paragraphs || []).map((paragraph, index) => <p key={`${post.slug}-paragraph-${index}`}>{paragraph}</p>)}
          </div>
        </div>
      </article>
    </main>
  );
}

function ArticleImage({ image, cover = false }) {
  const safeLink = safeHttpLink(image.link);
  const photo = <img src={image.src} alt={image.alt || ""} className={cover ? "max-h-[480px] w-full bg-[#F8E7C5] object-cover" : "mx-auto max-h-[620px] w-full rounded-xl object-contain"} />;
  return (
    <figure className={cover ? "" : "my-8"} itemScope itemType="https://schema.org/ImageObject" data-image-location={image.location || undefined}>
      {safeLink ? <a href={safeLink} target="_blank" rel="noopener noreferrer" aria-label={image.alt || image.caption || "Open linked image"}>{photo}</a> : photo}
      {(image.caption || image.description || image.location) && (
        <figcaption className="mx-auto mt-2 max-w-3xl px-5 text-sm leading-relaxed text-slate-600 sm:px-0">
          {image.caption && <span className="block font-semibold text-slate-700" itemProp="caption">{image.caption}</span>}
          {image.description && <span className="mt-1 block">{image.description}</span>}
          {image.location && <span className="mt-1 block text-xs text-slate-500" itemProp="contentLocation">Location: {image.location}</span>}
        </figcaption>
      )}
    </figure>
  );
}

function safeHttpLink(value) {
  if (!value) return "";
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
  } catch {
    return "";
  }
}
