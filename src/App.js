import React, { useState, useEffect, useRef } from 'react';

// --- MOCK PRODUCT DATA (All Meat Aisle Items) ---
const MOCK_PRODUCTS = [
  { sku_id: "MEA001", product_name: "Rotisserie Chicken", category: "meat", unit: "2.25lb", stock_on_hand: 38, reorder_level: 10, expiry_datetime: "2026-06-21T09:21:20Z", avg_daily_units_sold: 14, is_perishable: true, units_sold_last_24h: 6, cost_price: 4.00, our_price: 5.99 },
  { sku_id: "MEA002", product_name: "Ground Beef 75/25", category: "meat", unit: "1lb", stock_on_hand: 62, reorder_level: 15, expiry_datetime: "2026-06-25T05:21:20Z", avg_daily_units_sold: 18, is_perishable: true, units_sold_last_24h: 21, cost_price: 5.00, our_price: 7.49 },
  { sku_id: "MEA003", product_name: "Pork Chops", category: "meat", unit: "1.5lb", stock_on_hand: 8, reorder_level: 12, expiry_datetime: "2026-06-20T08:00:00Z", avg_daily_units_sold: 10, is_perishable: true, units_sold_last_24h: 15, cost_price: 6.50, our_price: 8.99 },
  { sku_id: "MEA004", product_name: "Ribeye Steak", category: "meat", unit: "12oz", stock_on_hand: 25, reorder_level: 8, expiry_datetime: "2026-06-28T14:30:00Z", avg_daily_units_sold: 5, is_perishable: true, units_sold_last_24h: 2, cost_price: 12.00, our_price: 16.99 }
];

// --- KAFKA PAYLOAD DATA ---
const MOCK_AGENT_RESULTS = [
  {
    agent_id: "agent_001",
    sku: "MEA001",
    recommendation: { suggested_modifier: -0.15, confidence: 0.94 },
    rationale: "Sluggish velocity threshold reached. Promotional markdown applied to accelerate target sales velocity and mitigate potential margin perishability loss."
  },
  {
    agent_id: "agent_001",
    sku: "MEA002",
    recommendation: { suggested_modifier: 0.10, confidence: 0.88 },
    rationale: "Velocity outperforming dynamic baseline. Strong rolling 24-hour acquisition signals support an optimization margin increase without altering customer retention caps."
  },
  {
    agent_id: "agent_001",
    sku: "MEA003",
    recommendation: { suggested_modifier: -0.25, confidence: 0.97 },
    rationale: "Imminent expiration risk matrix threshold. Urgent inventory clearance protocol initiated to clear remaining on-hand stock prior to product lifecycle termination."
  }
];

// --- COMPONENT: Individual Product Price Card ---
function ProductCard({ product, agentResponse }) {
  const [showReasoning, setShowReasoning] = useState(false);

  // Math & Logic for this specific item
  const suggestedModifier = agentResponse ? agentResponse.recommendation.suggested_modifier : 0;
  const currentPrice = (product.our_price * (1 + suggestedModifier)).toFixed(2);
  
  const isLowStock = product.stock_on_hand <= product.reorder_level;
  const velocityRatio = product.units_sold_last_24h / product.avg_daily_units_sold;
  const isSellingFast = velocityRatio > 1.1;

  const getDaysToExpiry = (expiryStr) => {
    if (!expiryStr) return 99;
    const diffTime = new Date(expiryStr).getTime() - new Date().getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };
  const daysToExpiry = getDaysToExpiry(product.expiry_datetime);

  return (
    <div style={{ backgroundColor: 'var(--color-background-secondary)', borderRadius: 'var(--border-radius-lg)', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '16px' }}>
      <div>
        <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', display: 'inline', lineHeight: '1.2' }}>{product.product_name}</h2>
        <span style={{ fontSize: '16px', color: 'var(--color-text-secondary)', marginLeft: '8px' }}>{product.unit}</span>
      </div>

      <div style={{ display: 'flex' }}>
        <span style={{ backgroundColor: 'var(--color-background-primary)', color: 'var(--color-text-secondary)', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{product.category}</span>
      </div>

      <div style={{ margin: '4px 0' }}>
        <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '4px', fontWeight: '500' }}>Today's shelf price</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
          <span style={{ fontSize: '32px', color: 'var(--color-text-primary)', fontWeight: '800', letterSpacing: '-0.5px' }}>${currentPrice}</span>
          {suggestedModifier !== 0 && (
            <span style={{ textDecoration: 'line-through', color: 'var(--color-text-secondary)', fontSize: '18px', fontWeight: '400' }}>${product.our_price.toFixed(2)}</span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-start' }}>
        {suggestedModifier < 0 && (
          <div style={{ background: '#E6F4EA', color: '#137333', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '700' }}>✓ Price reduced</div>
        )}
        {suggestedModifier > 0 && (
          <div style={{ background: '#FEF7E0', color: '#B06000', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '700' }}>⚠ Price increased</div>
        )}

        {product.is_perishable && (
          <div style={{ background: 'var(--color-background-primary)', color: 'var(--color-text-primary)', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '500', border: '1px solid var(--color-border-tertiary)' }}>🍃 Fresh product</div>
        )}

        {product.is_perishable && daysToExpiry <= 3 && daysToExpiry >= 0 && (
          <div style={{ background: '#FCE8E6', color: '#C5221F', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '700' }}>⏳ Best before: {daysToExpiry} days</div>
        )}

        {isLowStock && (
          <div style={{ color: 'var(--color-text-primary)', fontSize: '14px', fontWeight: '500', padding: '2px 0' }}>📦 In stock: <span style={{ fontWeight: '700', color: '#C5221F' }}>{product.stock_on_hand} units</span></div>
        )}

        {isSellingFast && (
          <div style={{ background: '#E8F0FE', color: '#1A73E8', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '700' }}>🔥 Selling fast</div>
        )}
      </div>

      {agentResponse && (
        <div style={{ borderTop: '1px solid var(--color-border-tertiary)', paddingTop: '16px', marginTop: '12px' }}>
          <div 
            onClick={() => setShowReasoning(!showReasoning)}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', minHeight: '36px' }}
          >
            <div>
              <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', display: 'block', fontWeight: '600', marginBottom: '2px' }}>AI PRICING RATIONALE</span>
            </div>
            <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', paddingLeft: '8px' }}>
              {showReasoning ? '▲' : '▼'}
            </span>
          </div>
          
          {showReasoning && (
            <div style={{ marginTop: '12px', padding: '14px', background: 'var(--color-background-primary)', borderRadius: '8px', fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: '1.5' }}>
              {agentResponse.rationale}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// --- MAIN APP COMPONENT ---
export default function App() {
  const [currentScreen, setCurrentScreen] = useState('SCANNER'); // 'SCANNER', 'AISLE_VIEW'
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const themeStyles = {
    '--color-background-primary': isDarkMode ? '#121212' : '#FFFFFF',
    '--color-background-secondary': isDarkMode ? '#1E1E1E' : '#F5F5F7',
    '--color-text-primary': isDarkMode ? '#FFFFFF' : '#1D1D1F',
    '--color-text-secondary': isDarkMode ? '#8E8E93' : '#6E6E73',
    '--color-border-tertiary': isDarkMode ? '#2C2C2E' : '#E5E5EA',
    '--border-radius-lg': '12px',
    '--color-accent': '#1D9E75'
  };

  useEffect(() => {
    if (currentScreen === 'SCANNER') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [currentScreen]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.log("Camera hardware unattached in sandbox.", err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    try {
      if (track && typeof track.getCapabilities === 'function') {
        const capabilities = track.getCapabilities();
        if (capabilities.torch) {
          await track.applyConstraints({ advanced: [{ torch: !torchOn }] });
          setTorchOn(!torchOn);
        }
      }
    } catch (e) {
      console.warn("Flashlight controls restricted by device.", e);
    }
  };

  return (
    <div style={{
      ...themeStyles,
      backgroundColor: 'var(--color-background-primary)',
      color: 'var(--color-text-primary)',
      minHeight: '100vh',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      transition: 'background-color 0.2s, color 0.2s',
      padding: '0 16px',
      overflowX: 'hidden'
    }}>
      <header style={{
        width: '100%',
        maxWidth: '480px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 0',
        borderBottom: '1px solid var(--color-border-tertiary)'
      }}>
        <span style={{ fontWeight: 'bold', fontSize: '18px', color: 'var(--color-accent)' }}>RetailPulse Vision</span>
        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          style={{ background: 'var(--color-background-secondary)', border: 'none', borderRadius: '20px', padding: '6px 12px', color: 'var(--color-text-primary)', cursor: 'pointer', fontSize: '14px', minHeight: '44px' }}
        >
          {isDarkMode ? '☀️ Light' : '🌙 Dark'}
        </button>
      </header>

      <main style={{ width: '100%', maxWidth: '480px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        
        {/* --- SCREEN 1: SCANNER --- */}
        {currentScreen === 'SCANNER' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '24px 0' }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', backgroundColor: '#000000', borderRadius: 'var(--border-radius-lg)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute' }} />
              <div style={{ position: 'absolute', border: '4px solid var(--color-accent)', width: '70%', height: '40%', boxSizing: 'border-box', zIndex: 2, pointerEvents: 'none' }} />
              <button onClick={toggleTorch} style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 4, background: torchOn ? 'var(--color-accent)' : 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: '44px', height: '44px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>🔦</button>
            </div>
            <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', marginTop: '16px', fontSize: '16px' }}>Point camera at retail shelf</p>

            <div style={{ margin: '24px 0', background: 'var(--color-background-secondary)', padding: '20px', borderRadius: 'var(--border-radius-lg)', textAlign: 'center' }}>
              <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '16px', fontWeight: '600' }}>Presentation Demo:</span>
              
              {/* NEW: Single button to scan the whole aisle */}
              <button 
                onClick={() => setCurrentScreen('AISLE_VIEW')} 
                style={{ background: 'var(--color-accent)', width: '100%', border: 'none', color: '#FFF', padding: '14px', borderRadius: '8px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold', minHeight: '44px' }}
              >
                📷 Scan "Meat" Shelf
              </button>
            </div>
          </div>
        )}

        {/* --- SCREEN 2: AISLE VIEW (All Items) --- */}
        {currentScreen === 'AISLE_VIEW' && (
          <div style={{ padding: '20px 0' }}>
            <button 
              onClick={() => setCurrentScreen('SCANNER')} 
              style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontSize: '16px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0 0 16px 0', minHeight: '44px', gap: '8px' }}
            >
              ← Back to Scanner
            </button>

            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '22px' }}>Meat Aisle</h3>
              <span style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>{MOCK_PRODUCTS.length} products detected</span>
            </div>

            {/* Render all products at once */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {MOCK_PRODUCTS.map(product => {
                const agentResponse = MOCK_AGENT_RESULTS.find(a => a.sku === product.sku_id);
                return (
                  <ProductCard 
                    key={product.sku_id} 
                    product={product} 
                    agentResponse={agentResponse} 
                  />
                );
              })}
            </div>
            
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--color-text-secondary)', fontSize: '13px' }}>
              End of detected items
            </div>
          </div>
        )}
      </main>
    </div>
  );
}