import React from 'react';
import Navbar from './components/Navbar';

const App = () => {
  return (
    <div className="app">
      <Navbar />
      <main>
        <section className="hero">
          <div className="container">
            <h1>Enterprise Video Meetings</h1>
            <p>Kalandurai provides secure, scalable video meeting solutions for businesses of all sizes. Connect with your team seamlessly.</p>
          </div>
        </section>

        <section className="features">
          <div className="container">
            <h2 className="section-title">Why Choose Kalandurai?</h2>
            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-icon">
                  <i className="fas fa-shield-alt"></i>
                </div>
                <h3>Secure Meetings</h3>
                <p>End-to-end encryption ensures your conversations stay private and secure.</p>
              </div>
              
              <div className="feature-card">
                <div className="feature-icon">
                  <i className="fas fa-users"></i>
                </div>
                <h3>Up to 50 Participants</h3>
                <p>Host large meetings with up to 50 participants without compromising quality.</p>
              </div>
              
              <div className="feature-card">
                <div className="feature-icon">
                  <i className="fas fa-mobile-alt"></i>
                </div>
                <h3>Mobile Friendly</h3>
                <p>Join meetings from any device with our optimized mobile applications.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="app-badges">
          <div className="container">
            <h2 className="section-title">Download Our App</h2>
            <p>Join meetings from anywhere with our mobile applications</p>
            
            <div className="badge-container">
              {process.env.STORE_ANDROID_URL && (
                <a href={process.env.STORE_ANDROID_URL} target="_blank" rel="noopener noreferrer" className="badge-link">
                  <img src="/images/google-play-badge.png" alt="Get it on Google Play" className="badge" />
                </a>
              )}
              
              {process.env.STORE_IOS_URL && (
                <a href={process.env.STORE_IOS_URL} target="_blank" rel="noopener noreferrer" className="badge-link">
                  <img src="/images/app-store-badge.png" alt="Download on the App Store" className="badge" />
                </a>
              )}
              
              {!process.env.STORE_ANDROID_URL && !process.env.STORE_IOS_URL && (
                <p>Coming soon</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;