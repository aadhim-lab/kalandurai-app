import React from 'react';

const Navbar = () => {
  return (
    <header>
      <div className="container">
        <nav className="navbar" aria-label="Main navigation">
          <a href="/" className="logo">Kalandurai<span>.</span></a>
          <ul className="nav-links">
            <li><a href="#features" aria-label="Go to features section">Features</a></li>
            <li><a href="#download" aria-label="Go to download section">Download</a></li>
            <li><a href="/admin" aria-label="Go to admin login page">Admin Login</a></li>
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;