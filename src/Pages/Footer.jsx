function Footer() {
  const message = "Hello SwiftTech! I saw your work on the Assignment Portal. I would like your services.";
  const contact = `https://wa.me/+2348100337199?text=${encodeURIComponent(message)}`;
  return <footer className="site-footer"><span>Assignment Hub</span><span>A better place to learn, one assignment at a time.</span><span>© {new Date().getFullYear()} · Designed by <a href={contact} target="_blank" rel="noopener noreferrer">SwiftTech</a></span></footer>;
}

export default Footer;
