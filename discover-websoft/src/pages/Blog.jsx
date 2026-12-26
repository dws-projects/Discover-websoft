import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { HiArrowRight, HiOutlineClock, HiOutlineSearch } from "react-icons/hi";
import { Link } from "react-router-dom";
import { initialBlogPosts } from "../data/blogPosts";
import { fetchPublishedBlog } from "../api/content";

export default function Blog() {
  const [category, setCategory] = useState("All Articles");
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState(initialBlogPosts);

  useEffect(() => {
    fetchPublishedBlog()
      .then(({ posts: livePosts, managed }) => setPosts(managed ? livePosts : initialBlogPosts))
      .catch(() => setPosts(initialBlogPosts));
  }, []);

  const categories = useMemo(
    () => ["All Articles", ...new Set(posts.map((post) => post.category))],
    [posts]
  );
  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory = category === "All Articles" || post.category === category;
      const matchesQuery = !normalizedQuery ||
        `${post.title} ${post.category} ${post.excerpt}`.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [category, posts, query]);

  return (
    <main className="overflow-hidden bg-[#FDF6E8] text-[#202020]">
      <section className="relative isolate bg-[#FFE7BC] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <span aria-hidden="true" className="animate-float-slow pointer-events-none absolute -right-10 top-8 h-44 w-44 rounded-full bg-gradient-to-br from-white/75 to-[#F5BD58]/35" />
        <span aria-hidden="true" className="animate-float-gentle pointer-events-none absolute -left-10 bottom-0 h-28 w-28 rounded-full bg-gradient-to-br from-white/70 to-[#F5BD58]/30" />
        <div className="relative mx-auto grid max-w-[1320px] items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-sm font-bold tracking-[.18em] text-[#A66A0A]">INSIGHTS &amp; IDEAS</p>
            <h1 className="mt-3 max-w-[720px] text-[26px] font-extrabold leading-[1.12] tracking-[-.025em] sm:text-[38px] lg:text-[48px]">
              Practical ideas for <span className="text-[#F5A623]">digital growth.</span>
            </h1>
            <p className="mt-4 max-w-[600px] text-[15px] leading-relaxed text-black sm:text-[17px]">
              Clear guidance on websites, e-commerce, branding, and digital marketing from the Discover Websoft team.
            </p>
            <Link to="/shop" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#242323] px-6 py-3.5 text-sm font-bold tracking-wide text-[#F7C66F] transition hover:bg-[#F5A623] hover:text-black">
              EXPLORE OUR SERVICES <HiArrowRight aria-hidden="true" />
            </Link>
          </motion.div>
          {posts[0] && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link to={`/blog/${posts[0].slug}`} className="group relative mx-auto block aspect-[1.45/1] w-full max-w-[540px] overflow-hidden rounded-[24px] border border-white/70 bg-gradient-to-br from-[#F8E7C5] to-[#F3CF8A] text-left shadow-[0_16px_36px_rgba(69,48,13,.18)]">
                {posts[0].image && (
                  <img
                    src={posts[0].image}
                    alt={posts[0].imageAlt || ""}
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-[#171717]/85 via-transparent to-transparent" />
                <span className="absolute bottom-0 left-0 right-0 p-5 text-white sm:p-7">
                  <span className="inline-flex rounded-full bg-[#F5A623] px-3 py-1 text-xs font-bold text-black">FEATURED ARTICLE</span>
                  <span className="mt-3 block text-xl font-bold leading-snug sm:text-2xl">{posts[0].title}</span>
                  <span className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#FFD789]">Read the article <HiArrowRight aria-hidden="true" /></span>
                </span>
              </Link>
            </motion.div>
          )}
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-10 grid items-end gap-5 md:grid-cols-[1fr_auto]">
            <div>
              <p className="text-sm font-bold tracking-[.16em] text-[#A66A0A]">FROM THE JOURNAL</p>
              <h2 className="mt-2 text-[24px] font-extrabold sm:text-3xl lg:text-4xl">Latest articles</h2>
            </div>
            <label className="flex h-12 w-full items-center gap-3 rounded-xl border border-[#E9CC91] bg-white/80 px-4 md:w-[320px]">
              <HiOutlineSearch className="shrink-0 text-xl" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles" className="min-w-0 flex-1 bg-transparent text-sm text-black outline-none placeholder:text-black" />
            </label>
          </div>
          <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${category === item ? "border-[#242323] bg-[#242323] text-[#F7C66F]" : "border-[#E9CC91] bg-white/70 text-black hover:border-[#F5A623]"}`}>
                {item}
              </button>
            ))}
          </div>
          {filteredPosts.length ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredPosts.map((post) => (
                <article key={post.slug} className="group overflow-hidden rounded-[20px] border border-[#EFD194] bg-white shadow-[0_8px_24px_rgba(69,48,13,.08)] transition hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(69,48,13,.13)]">
                  <Link to={`/blog/${post.slug}`} className="block aspect-[1.72/1] overflow-hidden bg-[#F8E7C5]">
                    <img src={post.image} alt={post.imageAlt || ""} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                  </Link>
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="rounded-full bg-[#FFF0CF] px-3 py-1.5 text-[#754A08]">{post.category}</span>
                      <span className="text-black">{post.date}</span>
                    </div>
                    <h3 className="mt-4 text-xl font-bold leading-snug">{post.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-black">{post.excerpt}</p>
                    <div className="mt-6 flex items-center justify-between border-t border-[#F0E3CA] pt-4">
                      <span className="flex items-center gap-1.5 text-sm text-black"><HiOutlineClock aria-hidden="true" />{post.readTime}</span>
                      <Link to={`/blog/${post.slug}`} className="inline-flex items-center gap-2 text-sm font-bold text-[#A66A0A] hover:text-black">Read article <HiArrowRight aria-hidden="true" /></Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#EFD194] bg-white/70 px-6 py-14 text-center">
              <h3 className="text-xl font-bold">No articles found</h3>
              <p className="mt-2 text-black">Try another search or choose a different topic.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
