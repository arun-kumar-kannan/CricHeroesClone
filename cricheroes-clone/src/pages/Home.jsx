import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaTrophy, FaChartLine, FaUsers, FaLaptopCode, FaCheckCircle } from 'react-icons/fa';

export default function Home() {
  return (
    <div className="landing-page" style={{ background: 'var(--bg-color)', minHeight: '100vh', color: 'var(--text-primary)', fontFamily: 'var(--font-body)' }}>
      {/* Minimal Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 48px', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="brand" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="brand-mark" style={{ background: 'var(--primary)', color: '#fff', padding: '8px', borderRadius: '8px', fontWeight: 'bold' }}>CH</span>
          <span className="brand-name" style={{ fontSize: '1.4rem', fontWeight: 700 }}>CricHeroes<em>Clone</em></span>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <Link to="/login" className="btn btn-ghost" style={{ fontWeight: 500 }}>Log in</Link>
          <Link to="/register" className="btn btn-primary" style={{ borderRadius: '99px', padding: '10px 24px' }}>Sign up</Link>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ textAlign: 'center', padding: '100px 20px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'inline-block', padding: '6px 16px', background: 'var(--surface-sec)', color: 'var(--primary)', borderRadius: '99px', fontSize: '0.85rem', fontWeight: 600, marginBottom: '24px' }}>
          ✨ The new standard for cricket tournament management
        </div>
        <h1 style={{ fontSize: '4.5rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: '24px', color: 'var(--text-primary)' }}>
          Manage your cricket leagues with precision.
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-sec)', maxWidth: '600px', margin: '0 auto 40px', lineHeight: 1.6 }}>
          Run your box-cricket league or turf tournament the way it deserves: real fixtures, a live points table, and a scorer console built for modern teams.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
          <Link to="/register" className="btn btn-primary" style={{ padding: '14px 32px', fontSize: '1.1rem', borderRadius: '99px', boxShadow: '0 4px 14px 0 rgba(37,99,235,0.39)' }}>
            Start for free
          </Link>
          <Link to="/tournaments" className="btn btn-outline" style={{ padding: '14px 32px', fontSize: '1.1rem', borderRadius: '99px', background: 'var(--surface)' }}>
            Browse tournaments
          </Link>
        </div>
      </section>

      {/* Key Features */}
      <section style={{ padding: '80px 20px', background: 'var(--surface)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '60px', fontWeight: 700 }}>Built for every role on the pitch</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '40px' }}>
            <FeatureCard 
              icon={<FaChartLine size={28} color="var(--primary)" />}
              title="Players"
              desc="Track your career stats automatically after every match you play. See your strike rate, average, and economy improve over time."
            />
            <FeatureCard 
              icon={<FaUsers size={28} color="var(--primary)" />}
              title="Team Managers"
              desc="Build a squad, manage join requests, and follow fixtures easily. Keep your team organized and ready for the next game."
            />
            <FeatureCard 
              icon={<FaTrophy size={28} color="var(--primary)" />}
              title="Organizers"
              desc="Run knockout, league, or group formats end-to-end. Let the platform handle standings, NRR, and automated fixtures."
            />
            <FeatureCard 
              icon={<FaLaptopCode size={28} color="var(--primary)" />}
              title="Scorers"
              desc="Record every ball live with a modern, one-thumb console. Broadcast the live score to the world with zero latency."
            />
          </div>
        </div>
      </section>

      {/* CTA Footer-ish section for Landing */}
      <section style={{ padding: '100px 20px', textAlign: 'center', background: 'var(--bg-color)' }}>
        <h2 style={{ fontSize: '3rem', fontWeight: 700, marginBottom: '24px' }}>Ready to step up to the crease?</h2>
        <p style={{ fontSize: '1.2rem', color: 'var(--text-sec)', marginBottom: '40px' }}>Join thousands of players and organizers already using CricHeroes Clone.</p>
        <Link to="/register" className="btn btn-primary" style={{ padding: '16px 40px', fontSize: '1.2rem', borderRadius: '99px', boxShadow: '0 4px 14px 0 rgba(37,99,235,0.39)' }}>
          Create an account
        </Link>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div style={{ padding: '32px', background: 'var(--surface)', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border)', transition: 'transform 0.2s', cursor: 'default' }}
         onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
         onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
      <div style={{ width: '60px', height: '60px', background: 'var(--surface-sec)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
        {icon}
      </div>
      <h3 style={{ fontSize: '1.4rem', fontWeight: 600, marginBottom: '12px' }}>{title}</h3>
      <p style={{ color: 'var(--text-sec)', lineHeight: 1.6 }}>{desc}</p>
    </div>
  );
}
