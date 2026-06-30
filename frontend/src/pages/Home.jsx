import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';
import logo from '../assets/images/monsterlogo.webp';
import tennisHero from '../assets/images/tennis-hero.png';
import MLChatbot from '../components/MLChatbot';


function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-page">
      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="logo">
            <img src={logo} alt="Monster Tennis Academy Logo" className="logo-icon" />
            <span className="logo-text">Monster Tennis Academy</span>
          </div>
          <div className="nav-links">
            <a href="#programs" className="nav-link">Programs</a>
            <a href="#coaches" className="nav-link">Coaches</a>
            <a href="#why-us" className="nav-link">Why Us</a>
            <a href="#contact" className="nav-link">Contact</a>
            <button className="btn-login" onClick={() => navigate('/login')}>
              Login
            </button>
            <button className="btn-signup" onClick={() => navigate('/register')}>
              Try Free Trial
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <h1 className="hero-title">
              Develop Your Tennis Skills
              <span className="gradient-text"> at Monster Tennis Academy</span>
            </h1>
            <p className="hero-subtitle">
              Join 200+ students learning from expert coaches at KL's premier tennis academy. 
              Whether you're a beginner or competitive player, we have the perfect program for you.
            </p>
            <div className="hero-buttons">
              <button className="btn-primary-large" onClick={() => navigate('/register')}>
                Book Your Free Trial
                <span className="arrow">→</span>
              </button>
              <button className="btn-secondary-large" onClick={() => document.getElementById('programs').scrollIntoView({ behavior: 'smooth' })}>
                View Programs
              </button>
            </div>
            <div className="hero-stats">
              <div className="stat">
                <div className="stat-number">200+</div>
                <div className="stat-label">Active Students</div>
              </div>
              <div className="stat">
                <div className="stat-number">15</div>
                <div className="stat-label">Certified Coaches</div>
              </div>
              <div className="stat">
                <div className="stat-number">5</div>
                <div className="stat-label">World-Class Courts</div>
              </div>
            </div>
          </div>
          
          {/* RIGHT SIDE - PHOTO */}
          <div className="hero-image">
          <img 
            src={tennisHero}  // ✅ CHANGE THIS
            alt="Professional tennis coaching" 
            className="hero-photo"
          />
          </div>
        </div>
      </section>

      {/* Why Us Section */}
      <section id="why-us" className="why-us-section">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Why Monster Tennis Academy?</h2>
            <p className="section-subtitle">
              Excellence in every aspect of tennis education
            </p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon purple">👨‍🏫</div>
              <h3 className="feature-title">Expert Coaching</h3>
              <p className="feature-description">
                Our 15 certified coaches have 50+ years of combined experience. 
                Personalized training for every skill level.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon blue">🏆</div>
              <h3 className="feature-title">Proven Results</h3>
              <p className="feature-description">
                Our students regularly win regional tournaments and improve their 
                rankings. Join our winning community.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon green">🏅</div>
              <h3 className="feature-title">World-Class Facilities</h3>
              <p className="feature-description">
                5 professionally maintained courts. Outdoor and covered facilities 
                for year-round training.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon orange">📅</div>
              <h3 className="feature-title">Flexible Scheduling</h3>
              <p className="feature-description">
                Classes 7 AM to 7 PM. Private lessons, group sessions, and 
                tournament prep programs available.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon pink">💰</div>
              <h3 className="feature-title">Affordable Programs</h3>
              <p className="feature-description">
                Competitive pricing with flexible packages. Student discounts 
                and group rates available.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon teal">🌟</div>
              <h3 className="feature-title">Supportive Community</h3>
              <p className="feature-description">
                More than training—build friendships, compete in monthly tournaments, 
                and grow as a player.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Programs Section */}
      <section id="programs" className="programs-section">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Our Programs</h2>
            <p className="section-subtitle">
              Designed for every age and skill level
            </p>
          </div>
          <div className="programs-grid">
            <div className="program-card">
              <div className="program-header">
                <span className="program-age">Ages 4-8</span>
                <h3 className="program-title">Junior Basics</h3>
              </div>
              <p className="program-description">
                Introduction to tennis fundamentals. Fun, game-based learning to build 
                confidence and love for the sport.
              </p>
              <div className="program-details">
                <span className="detail-item">⏱️ 45 minutes/session</span>
                <span className="detail-item">👥 Max 4 students</span>
                <span className="detail-item">🗓️ 2x/week</span>
              </div>
              <div className="program-price">
                <span className="price-label">From</span>
                <span className="price-amount">RM 150/week</span>
              </div>
              <button className="btn-learn-more" onClick={() => navigate('/register')}>
                Book Free Trial →
              </button>
            </div>

            <div className="program-card featured">
              <div className="program-badge">Most Popular</div>
              <div className="program-header">
                <span className="program-age">Ages 9-13</span>
                <h3 className="program-title">Intermediate Training</h3>
              </div>
              <p className="program-description">
                Build proper technique and strategy. Perfect for players ready to 
                compete and improve their game.
              </p>
              <div className="program-details">
                <span className="detail-item">⏱️ 60 minutes/session</span>
                <span className="detail-item">👥 Max 3 students</span>
                <span className="detail-item">🗓️ 3x/week</span>
              </div>
              <div className="program-price">
                <span className="price-label">From</span>
                <span className="price-amount">RM 200/week</span>
              </div>
              <button className="btn-learn-more primary" onClick={() => navigate('/register')}>
                Book Free Trial →
              </button>
            </div>

            <div className="program-card">
              <div className="program-header">
                <span className="program-age">Ages 14+</span>
                <h3 className="program-title">Competitive Elite</h3>
              </div>
              <p className="program-description">
                Advanced players focused on rankings and tournament success. 
                Includes strength training and match play.
              </p>
              <div className="program-details">
                <span className="detail-item">⏱️ 90 minutes/session</span>
                <span className="detail-item">👥 Individual</span>
                <span className="detail-item">🗓️ 4-5x/week</span>
              </div>
              <div className="program-price">
                <span className="price-label">From</span>
                <span className="price-amount">RM 300/week</span>
              </div>
              <button className="btn-learn-more" onClick={() => navigate('/register')}>
                Book Free Trial →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Coaches Section */}
      <section id="coaches" className="coaches-section">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Meet Our Coaches</h2>
            <p className="section-subtitle">
              Expert instructors passionate about tennis education
            </p>
          </div>
          <div className="coaches-grid">
            <div className="coach-card">
              <div className="coach-image">👨‍🏫</div>
              <h3 className="coach-name">Coach Sarah</h3>
              <p className="coach-specialty">Junior Development Specialist</p>
              <p className="coach-bio">
                20+ years coaching. Former Malaysian National Player. 
                Specializes in building foundations and confidence in young players.
              </p>
              <div className="coach-tags">
                <span className="tag">#JuniorCoach</span>
                <span className="tag">#Fundamentals</span>
                <span className="tag">#FYoung</span>
              </div>
            </div>

            <div className="coach-card">
              <div className="coach-image">👨‍🏫</div>
              <h3 className="coach-name">Coach Mike</h3>
              <p className="coach-specialty">Competitive Training Coach</p>
              <p className="coach-bio">
                15+ years experience. ITF Certified. Trained 5 state-level competitors. 
                Focuses on match strategy and tournament preparation.
              </p>
              <div className="coach-tags">
                <span className="tag">#Tournament</span>
                <span className="tag">#Strategy</span>
                <span className="tag">#Advanced</span>
              </div>
            </div>

            <div className="coach-card">
              <div className="coach-image">👩‍🏫</div>
              <h3 className="coach-name">Coach Lisa</h3>
              <p className="coach-specialty">Technical Excellence Coach</p>
              <p className="coach-bio">
                Former WTA player. Expert in stroke technique and biomechanics. 
                Works with all levels from beginners to competitive players.
              </p>
              <div className="coach-tags">
                <span className="tag">#Technique</span>
                <span className="tag">#AllLevels</span>
                <span className="tag">#Pro</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="testimonials-section">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">What Our Students Say</h2>
            <p className="section-subtitle">
              Real stories from our tennis community
            </p>
          </div>
          <div className="testimonials-grid">
            <div className="testimonial-card">
              <div className="testimonial-stars">⭐⭐⭐⭐⭐</div>
              <p className="testimonial-text">
                "My daughter started at age 6 and has improved so much! 
                Coach Sarah makes learning fun and engaging. Highly recommended!"
              </p>
              <div className="testimonial-author">
                <p className="author-name">Rachel Lee</p>
                <p className="author-subtitle">Parent • Student since 2024</p>
              </div>
            </div>

            <div className="testimonial-card">
              <div className="testimonial-stars">⭐⭐⭐⭐⭐</div>
              <p className="testimonial-text">
                "Competitive training helped me make it to the state finals! 
                The personalized coaching and tournament experience are incredible."
              </p>
              <div className="testimonial-author">
                <p className="author-name">Ahmad Hassan</p>
                <p className="author-subtitle">Student • Competitive Elite</p>
              </div>
            </div>

            <div className="testimonial-card">
              <div className="testimonial-stars">⭐⭐⭐⭐⭐</div>
              <p className="testimonial-text">
                "Best tennis academy in KL! Professional facilities, expert coaches, 
                and a supportive community. Worth every ringgit."
              </p>
              <div className="testimonial-author">
                <p className="author-name">Michelle Wong</p>
                <p className="author-subtitle">Parent • 2 children enrolled</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="about-section">
        <div className="about-container">
          <div className="about-content">
            <h2 className="about-title">About Monster Tennis Academy</h2>
            <p className="about-text">
              Established in 2018, Monster Tennis Academy is Kuala Lumpur's premier 
              tennis training facility. With 5 professional courts, 15 certified coaches, 
              and over 200 active students, we're dedicated to developing tennis excellence 
              at every level.
            </p>
            <p className="about-text">
              We believe in holistic development—combining expert coaching, world-class 
              facilities, and a supportive community to help every student reach their 
              potential. Whether your goal is recreational enjoyment or competitive success, 
              we have the program and expertise to get you there.
            </p>
            <div className="about-stats">
              <div className="about-stat">
                <div className="about-stat-number">8+ Years</div>
                <div className="about-stat-label">Of Excellence</div>
              </div>
              <div className="about-stat">
                <div className="about-stat-number">200+</div>
                <div className="about-stat-label">Active Students</div>
              </div>
              <div className="about-stat">
                <div className="about-stat-number">15</div>
                <div className="about-stat-label">Certified Coaches</div>
              </div>
            </div>
          </div>
          <div className="about-image">
            <div className="about-image-placeholder">
              <div className="tennis-court-illustration">
                <div className="court-line"></div>
                <div className="court-line"></div>
                <div className="court-net"></div>
                <div className="tennis-ball">🎾</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-container">
          <h2 className="cta-title">Ready to Start Your Tennis Journey?</h2>
          <p className="cta-subtitle">
            Book your free trial lesson today. No commitment, just pure tennis!
          </p>
          <button className="btn-cta" onClick={() => navigate('/register')}>
            Book Free Trial
            <span className="arrow">→</span>
          </button>
          <p className="cta-small">First lesson free • No credit card required • Cancel anytime</p>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="footer">
        <div className="footer-container">
          <div className="footer-column">
            <h3 className="footer-logo">
              <img src={logo} alt="Logo" className="footer-logo-img" />
              Monster Tennis Academy
            </h3>
            <p className="footer-text">
              Premier tennis training facility in Kuala Lumpur
            </p>
          </div>
          <div className="footer-column">
            <h4 className="footer-heading">Quick Links</h4>
            <a href="#why-us" className="footer-link">Why Us</a>
            <a href="#programs" className="footer-link">Programs</a>
            <a href="#coaches" className="footer-link">Coaches</a>
            <a href="#contact" className="footer-link">Contact</a>
          </div>
          <div className="footer-column">
            <h4 className="footer-heading">Account</h4>
            <a href="/login" className="footer-link">Login</a>
            <a href="/register" className="footer-link">Sign Up</a>
            <a href="/booking" className="footer-link">Book Session</a>
          </div>
          <div className="footer-column">
            <h4 className="footer-heading">Get in Touch</h4>
            <p className="footer-text">📍 Mont Kiara, KL</p>
            <p className="footer-text">📞 +60 3-XXXX-XXXX</p>
            <p className="footer-text">📧 info@monstertenniskl.com</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 Monster Tennis Academy. All rights reserved.</p>
        </div>
        <MLChatbot />
      </footer>
    </div>
  );
}

export default Home;