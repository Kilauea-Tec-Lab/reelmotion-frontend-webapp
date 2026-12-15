import { Helmet } from "react-helmet-async";

const DEFAULTS = {
  title: "Reelmotion AI — Professional Video Ads for Your Business, No Experience Needed",
  description:
    "Create professional video ads, product videos and reels with AI. A guided chat asks simple questions, makes the video, images and voiceover, and an AI editor finishes it for you. No subscription — pay only for what you use.",
  image: "https://reelmotion.ai/logos/og-reelmotion-b2b.png",
  url: "https://reelmotion.ai/",
};

export default function SEO({
  title,
  description,
  image,
  url,
  type = "website",
  noindex = false,
  lang = "en",
}) {
  const t = title || DEFAULTS.title;
  const d = description || DEFAULTS.description;
  const img = image || DEFAULTS.image;
  const u = url || DEFAULTS.url;

  return (
    <Helmet>
      <html lang={lang} />
      <title>{t}</title>
      <meta name="description" content={d} />
      <link rel="canonical" href={u} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      <meta property="og:type" content={type} />
      <meta property="og:url" content={u} />
      <meta property="og:title" content={t} />
      <meta property="og:description" content={d} />
      <meta property="og:image" content={img} />
      <meta property="og:site_name" content="Reelmotion AI" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={t} />
      <meta name="twitter:description" content={d} />
      <meta name="twitter:image" content={img} />
    </Helmet>
  );
}
