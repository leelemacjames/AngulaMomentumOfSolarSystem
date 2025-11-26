import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, LineChart, Line, ScatterChart, Scatter } from 'recharts';
import { Info, ChevronDown, ChevronUp, Calculator } from 'lucide-react';

const SolarAngularMomentum = () => {
  const [includeOort, setIncludeOort] = useState(false);
  const [showDetails, setShowDetails] = useState({});
  const [activeView, setActiveView] = useState('distribution');
  const [densityModel, setDensityModel] = useState('polynomial'); // 'constant', 'linear', or 'polynomial'
  const [showAnswers, setShowAnswers] = useState({});
  const [selectedRadius, setSelectedRadius] = useState(0); // For interactive chart hover
  
  // Solar data
  const sunData = {
    name: 'Sun',
    mass: 1.99e30,
    radius: 695000, // km (6.9e10 cm)
    rotPeriod: 24.6,
    color: '#FDB813'
  };

  // Planetary data with orbital parameters from HyperPhysics
  const planetaryData = [
    { name: 'Mercury', orbitRadius: 57.9e6, period: 87.97, mass: 3.30e23, rotRadius: 2439, rotPeriod: 58.65, color: '#8C7853' },
    { name: 'Venus', orbitRadius: 108.2e6, period: 224.70, mass: 4.87e24, rotRadius: 6052, rotPeriod: 243.02, color: '#FFC649' },
    { name: 'Earth', orbitRadius: 149.6e6, period: 365.26, mass: 5.97e24, rotRadius: 6378, rotPeriod: 0.99, color: '#4A90E2' },
    { name: 'Mars', orbitRadius: 227.9e6, period: 686.98, mass: 6.42e23, rotRadius: 3396, rotPeriod: 1.03, color: '#E27B58' },
    { name: 'Jupiter', orbitRadius: 778.3e6, period: 4332.71, mass: 1.90e27, rotRadius: 71492, rotPeriod: 0.41, color: '#C88B3A' },
    { name: 'Saturn', orbitRadius: 1427e6, period: 10759.50, mass: 5.68e26, rotRadius: 60268, rotPeriod: 0.45, color: '#FAD5A5' },
    { name: 'Uranus', orbitRadius: 2871e6, period: 30685.00, mass: 8.68e25, rotRadius: 25559, rotPeriod: 0.72, color: '#4FD0E0' },
    { name: 'Neptune', orbitRadius: 4497e6, period: 60190.00, mass: 1.02e26, rotRadius: 24764, rotPeriod: 0.67, color: '#4166F5' }
  ];

  const oortData = {
    name: 'Oort Cloud',
    mass: 5 * 5.97e24,
    orbitRadius: 50000 * 1.496e8,
    period: 50000 * 365.26,
    color: '#999999'
  };

  // Constants
  const G = 6.674e-11;
  const AU = 1.496e11;

  // Custom Tooltip that also updates the selected radius
  const CustomTooltip = ({ active, payload }) => {
    // Update selectedRadius when tooltip is active
    React.useEffect(() => {
      if (active && payload && payload[0]) {
        setSelectedRadius(payload[0].payload.x);
      }
    }, [active, payload]);

    if (active && payload && payload[0]) {
      return (
        <div style={{
          background: 'rgba(10, 14, 39, 0.95)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          borderRadius: '8px',
          padding: '0.5rem',
          color: '#e8eaf6'
        }}>
          <div>r/R☉ = {payload[0].payload.x.toFixed(2)}</div>
          <div>density: {payload[0].value.toFixed(2)} g/cm³</div>
        </div>
      );
    }
    return null;
  };

  // Polynomial density function for the Sun: D(x) = 519x⁴ - 1630x³ + 1844x² - 889x + 155
  const solarDensityPolynomial = (x) => {
    return 519 * Math.pow(x, 4) - 1630 * Math.pow(x, 3) + 1844 * Math.pow(x, 2) - 889 * x + 155;
  };

  // Calculate solar density profile data
  const solarDensityData = useMemo(() => {
    const points = [];
    for (let x = 0; x <= 1; x += 0.02) {
      let density;
      if (densityModel === 'constant') {
        density = 1.41; // Average solar density in g/cm³
      } else if (densityModel === 'linear') {
        const rhoC = 4 * 1.41; // Central density for linear model
        density = rhoC * (1 - x);
      } else {
        density = solarDensityPolynomial(x);
      }
      points.push({
        x: x,
        radius: x * 6.9e5, // in km
        density: density
      });
    }
    return points;
  }, [densityModel]);

  // Calculate orbital angular momentum: L = 2π m r² / T
  const calcOrbitalL = (mass, radius, period) => {
    const radiusM = radius * 1000;
    const periodS = period * 24 * 60 * 60;
    return (2 * Math.PI * mass * radiusM * radiusM) / periodS;
  };

  // Calculate rotational angular momentum based on model
  const calcRotationalL = (mass, radius, period, model) => {
    const radiusM = radius * 1000;
    const periodS = period * 24 * 60 * 60;
    const omega = (2 * Math.PI) / periodS;
    
    let I;
    if (model === 'constant') {
      I = (2/5) * mass * radiusM * radiusM;
    } else if (model === 'linear') {
      I = (4/15) * mass * radiusM * radiusM;
    } else {
      // For realistic sun, use ~0.06 from observations
      I = 0.06 * mass * radiusM * radiusM;
    }
    
    return I * omega;
  };

  // Calculate orbital velocity from Kepler's laws: v = 2πr/T
  const calcOrbitalVelocity = (radius, period) => {
    const radiusM = radius * 1000;
    const periodS = period * 24 * 60 * 60;
    return (2 * Math.PI * radiusM) / periodS;
  };

  // Calculate moment of inertia for different models
  const calcMomentOfInertia = (model, mass, radius) => {
    const radiusM = radius * 1000;
    if (model === 'constant') {
      return (2/5) * mass * radiusM * radiusM;
    } else if (model === 'linear') {
      return (4/15) * mass * radiusM * radiusM;
    } else {
      // Realistic sun
      return 0.06 * mass * radiusM * radiusM;
    }
  };

  // Calculate central pressure for different models
  const calcCentralPressure = (model, mass, radius) => {
    const M = mass; // kg
    const R = radius * 1000; // m
    
    if (model === 'constant') {
      // Pc = (3/8π) GM²/R⁴
      return (3 / (8 * Math.PI)) * G * M * M / Math.pow(R, 4);
    } else if (model === 'linear') {
      // Pc = (8/3π) Gρc²R²
      const rhoC = 4 * (3 * M / (4 * Math.PI * Math.pow(R, 3))); // in kg/m³
      return (8 / (3 * Math.PI)) * G * rhoC * rhoC * R * R;
    } else {
      // For polynomial, use approximation
      const avgRho = M / ((4/3) * Math.PI * Math.pow(R, 3));
      return G * M * avgRho / R;
    }
  };

  // Calculate pressure at radius x (fractional)
  const calcPressureAtRadius = (model, mass, radius, x) => {
    const M = mass; // kg
    const R = radius * 1000; // m
    const avgRho = M / ((4/3) * Math.PI * Math.pow(R, 3)); // kg/m³
    
    if (model === 'constant') {
      // P(r) = (2πGρ²/3)(R² - r²)
      const rho = avgRho;
      return (2 * Math.PI * G * rho * rho / 3) * (R * R * (1 - x * x));
    } else if (model === 'linear') {
      // Linear model has more complex pressure profile
      const rhoC = 4 * avgRho;
      // Approximate: P(x) ≈ Pc(1 - x)^n with n≈2
      const Pc = (8 / (3 * Math.PI)) * G * rhoC * rhoC * R * R;
      return Pc * Math.pow(1 - x, 2);
    } else {
      // Polynomial: use hydrostatic approximation
      const Pc = calcCentralPressure(model, mass, radius);
      // Rough approximation based on enclosed mass
      return Pc * Math.pow(1 - x, 1.5);
    }
  };

  // Calculate enclosed mass at radius x (fractional)
  const calcEnclosedMass = (model, totalMass, x) => {
    if (model === 'constant') {
      return totalMass * Math.pow(x, 3);
    } else if (model === 'linear') {
      // m(r) = M[x³ - (3/4)x⁴]
      return totalMass * (Math.pow(x, 3) - 0.75 * Math.pow(x, 4));
    } else {
      // For polynomial, integrate numerically (simplified)
      // Approximate: more mass concentrated in center
      return totalMass * Math.pow(x, 2.5);
    }
  };

  // Calculate all angular momenta
  const angularMomentumData = useMemo(() => {
    const planetOrbital = planetaryData.map(p => ({
      ...p,
      orbitalL: calcOrbitalL(p.mass, p.orbitRadius, p.period),
      rotationalL: calcRotationalL(p.mass, p.rotRadius, p.rotPeriod, densityModel),
      orbitalVelocity: calcOrbitalVelocity(p.orbitRadius, p.period),
      momentOfInertia: calcMomentOfInertia(densityModel, p.mass, p.rotRadius)
    }));

    const sunRotational = {
      ...sunData,
      rotationalL: calcRotationalL(sunData.mass, sunData.radius, sunData.rotPeriod, densityModel),
      momentOfInertia: calcMomentOfInertia(densityModel, sunData.mass, sunData.radius),
      centralPressure: calcCentralPressure(densityModel, sunData.mass, sunData.radius)
    };

    const oort = includeOort ? {
      ...oortData,
      orbitalL: calcOrbitalL(oortData.mass, oortData.orbitRadius, oortData.period)
    } : null;

    const totalOrbital = planetOrbital.reduce((sum, p) => sum + p.orbitalL, 0) + (oort ? oort.orbitalL : 0);
    const totalRotational = planetOrbital.reduce((sum, p) => sum + p.rotationalL, 0) + sunRotational.rotationalL;
    const total = totalOrbital + totalRotational;

    return {
      planets: planetOrbital,
      sun: sunRotational,
      oort,
      totals: {
        orbital: totalOrbital,
        rotational: totalRotational,
        total
      }
    };
  }, [includeOort, densityModel]);

  // Prepare data for pie chart
  const pieData = useMemo(() => {
    const data = [
      { name: 'Jupiter Orbital', value: angularMomentumData.planets[4].orbitalL, color: '#C88B3A' },
      { 
        name: 'Other Planets Orbital', 
        value: angularMomentumData.totals.orbital - angularMomentumData.planets[4].orbitalL - (angularMomentumData.oort?.orbitalL || 0),
        color: '#7B68A6'
      },
      { name: 'Sun Rotational', value: angularMomentumData.sun.rotationalL, color: '#FDB813' },
      { name: 'Planet Rotational', value: angularMomentumData.totals.rotational - angularMomentumData.sun.rotationalL, color: '#E8743B' }
    ];

    if (angularMomentumData.oort) {
      data.push({ name: 'Oort Cloud', value: angularMomentumData.oort.orbitalL, color: '#999999' });
    }

    return data.filter(d => d.value > 0);
  }, [angularMomentumData]);

  // Prepare data for bar chart
  const barData = useMemo(() => {
    return angularMomentumData.planets.map(p => ({
      name: p.name,
      orbital: p.orbitalL,
      rotational: p.rotationalL,
      color: p.color
    }));
  }, [angularMomentumData]);

  // Prepare orbital velocity data
  const orbitalVelocityData = useMemo(() => {
    return angularMomentumData.planets.map(p => ({
      name: p.name,
      distance: p.orbitRadius / 1e6,
      velocity: p.orbitalVelocity / 1000,
      color: p.color
    }));
  }, [angularMomentumData]);

  const formatScientific = (num) => {
    if (num === 0) return '0';
    const exponent = Math.floor(Math.log10(Math.abs(num)));
    const mantissa = (num / Math.pow(10, exponent)).toFixed(2);
    return `${mantissa} × 10^${exponent}`;
  };

  const formatPercentage = (part, whole) => {
    return ((part / whole) * 100).toFixed(2);
  };

  // Calculate center of mass
  const centerOfMass = useMemo(() => {
    let totalMomentumX = 0;
    let totalMomentumY = 0;
    let totalMass = sunData.mass;

    angularMomentumData.planets.forEach(planet => {
      const angle = Math.random() * 2 * Math.PI;
      totalMomentumX += planet.mass * planet.orbitRadius * Math.cos(angle);
      totalMomentumY += planet.mass * planet.orbitRadius * Math.sin(angle);
      totalMass += planet.mass;
    });

    const cmX = totalMomentumX / totalMass;
    const cmY = totalMomentumY / totalMass;
    const distanceFromSun = Math.sqrt(cmX * cmX + cmY * cmY);
    
    return {
      distance: distanceFromSun,
      sunRadii: distanceFromSun / (sunData.radius * 1000)
    };
  }, [angularMomentumData]);

  // Questions data
  const questions = [
    {
      id: 'q1',
      question: 'What is the estimated core density of the Sun using the polynomial model?',
      hint: 'Evaluate D(x) at x = 0',
      answer: 'D(0) = 519(0)⁴ - 1630(0)³ + 1844(0)² - 889(0) + 155 = 155 g/cm³',
      calculation: `At the core, x = 0, so D(0) = 155 g/cm³. This is about 110 times the average solar density!`
    },
    {
      id: 'q2',
      question: 'At what radius does the density fall to 50% of the core density?',
      hint: 'Find x where D(x) = 77.5 g/cm³',
      answer: 'x ≈ 0.11, or about 11% of the solar radius (≈76,000 km from center)',
      calculation: `We need D(x) = 155/2 = 77.5. By plotting or numerical methods, x ≈ 0.11. This shows how rapidly density drops in the Sun!`
    },
    {
      id: 'q3',
      question: 'What is the density at 90% of the solar radius (near the surface)?',
      hint: 'Calculate D(0.9)',
      answer: 'D(0.9) ≈ 0.79 g/cm³',
      calculation: `D(0.9) = 519(0.9)⁴ - 1630(0.9)³ + 1844(0.9)² - 889(0.9) + 155
= 340.5 - 1188.3 + 1493.6 - 800.1 + 155 = 0.79 g/cm³
This is less than water density, showing how tenuous the outer Sun is!`
    },
    {
      id: 'q4',
      question: 'How does the moment of inertia change between constant density and realistic models?',
      hint: 'Compare I = (2/5)MR² vs I ≈ 0.06MR²',
      answer: 'The realistic Sun has I ≈ 0.15 × (constant density model)',
      calculation: `Constant density: I = 0.4MR²
Realistic (polynomial): I ≈ 0.06MR²
Ratio: 0.06/0.4 = 0.15 = 15%
The realistic Sun's moment of inertia is much smaller because mass is concentrated in the core!`
    },
    {
      id: 'q5',
      question: 'Estimate the Sun\'s total mass by integrating the density profile',
      hint: 'M = ∫₀¹ D(x) · 4πx² · R³ dx, where R = 6.9×10¹⁰ cm',
      answer: 'M ≈ 2.7 × 10³³ g (compare to actual: 1.99 × 10³³ g)',
      calculation: `M(x) = 4π∫[519x⁴ - 1630x³ + 1844x² - 889x + 155]x² dx
= 4π[519x⁷/7 - 1630x⁶/6 + 1844x⁵/5 - 889x⁴/4 + 155x³/3]₀¹
= 4π[74.14 - 271.67 + 368.80 - 222.25 + 51.67] = 4π(0.69) = 8.71
Multiply by R³ = (6.9×10¹⁰)³ cm³ → M ≈ 2.7×10³³ g
The polynomial overestimates by ~36% but captures the right order of magnitude!`
    },
    {
      id: 'q6',
      question: 'Why does Jupiter dominate the solar system\'s angular momentum?',
      hint: 'Consider L ∝ mr² and compare Jupiter\'s contribution',
      answer: 'L ∝ mr². Jupiter has both large mass AND large orbital radius',
      calculation: `Jupiter: L_J ≈ 1.9×10⁴³ kg·m²/s
Total: L_total ≈ 3.1×10⁴³ kg·m²/s
Jupiter's contribution: 61%
Even though Jupiter has only 0.1% of system mass, its orbital radius (5.2 AU) makes mr² huge!
Compare: Earth's L_E ≈ 2.7×10⁴⁰ (1000× smaller despite being at 1 AU)`
    }
  ];

  const toggleAnswer = (id) => {
    setShowAnswers(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(to bottom, #0a0e27 0%, #1a1f3a 50%, #2d1b4e 100%)',
      color: '#e8eaf6',
      fontFamily: '"Space Mono", "Courier New", monospace',
      padding: '2rem 1rem'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <header style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{
            fontSize: 'clamp(2rem, 5vw, 3.5rem)',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '1rem',
            letterSpacing: '-0.02em'
          }}>
            Angular Momentum of the Solar System
          </h1>
          <p style={{
            fontSize: '1.1rem',
            color: '#b0b8d4',
            maxWidth: '700px',
            margin: '0 auto',
            lineHeight: '1.6'
          }}>
            An interactive exploration for IB Physics students
          </p>
        </header>

        {/* Controls */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setActiveView('distribution')}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: activeView === 'distribution' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
              >
                Distribution
              </button>
              <button
                onClick={() => setActiveView('solarStructure')}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: activeView === 'solarStructure' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
              >
                Solar Structure
              </button>
              <button
                onClick={() => setActiveView('questions')}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: activeView === 'questions' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
              >
                Practice Questions
              </button>
              <button
                onClick={() => setActiveView('comparison')}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: activeView === 'comparison' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
              >
                Planets
              </button>
              <button
                onClick={() => setActiveView('orbitalMechanics')}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: activeView === 'orbitalMechanics' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
              >
                Orbital Mechanics
              </button>
              <button
                onClick={() => setActiveView('physics')}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: activeView === 'physics' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
              >
                Physics Concepts
              </button>
            </div>
            
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              cursor: 'pointer',
              padding: '0.5rem 1rem',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '8px'
            }}>
              <input
                type="checkbox"
                checked={includeOort}
                onChange={(e) => setIncludeOort(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.95rem' }}>Include Oort Cloud (~5 M⊕)</span>
            </label>
          </div>
        </div>

        {/* Distribution View */}
        {activeView === 'distribution' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            {/* Pie Chart */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Total Distribution</h2>
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${formatPercentage(entry.value, angularMomentumData.totals.total)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatScientific(value) + ' kg·m²/s'}
                    contentStyle={{
                      background: 'rgba(10, 14, 39, 0.95)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: '#e8eaf6'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Key Statistics */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Key Statistics</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{
                  background: 'rgba(102, 126, 234, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #667eea'
                }}>
                  <div style={{ fontSize: '0.9rem', color: '#b0b8d4', marginBottom: '0.25rem' }}>Total Angular Momentum</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 'bold' }}>
                    {formatScientific(angularMomentumData.totals.total)} kg·m²/s
                  </div>
                </div>

                <div style={{
                  background: 'rgba(200, 139, 58, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #C88B3A'
                }}>
                  <div style={{ fontSize: '0.9rem', color: '#b0b8d4', marginBottom: '0.25rem' }}>Jupiter's Contribution</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 'bold' }}>
                    {formatPercentage(angularMomentumData.planets[4].orbitalL, angularMomentumData.totals.total)}%
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#b0b8d4', marginTop: '0.5rem' }}>
                    {formatScientific(angularMomentumData.planets[4].orbitalL)} kg·m²/s
                  </div>
                </div>

                <div style={{
                  background: 'rgba(253, 184, 19, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #FDB813'
                }}>
                  <div style={{ fontSize: '0.9rem', color: '#b0b8d4', marginBottom: '0.25rem' }}>Sun's Rotational L</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 'bold' }}>
                    {formatPercentage(angularMomentumData.sun.rotationalL, angularMomentumData.totals.total)}%
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#b0b8d4', marginTop: '0.5rem' }}>
                    {formatScientific(angularMomentumData.sun.rotationalL)} kg·m²/s
                  </div>
                </div>

                <div style={{
                  background: 'rgba(118, 75, 162, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #764ba2'
                }}>
                  <div style={{ fontSize: '0.9rem', color: '#b0b8d4', marginBottom: '0.25rem' }}>Orbital vs Rotational</div>
                  <div style={{ fontSize: '1rem', fontWeight: 'bold' }}>
                    Orbital: {formatPercentage(angularMomentumData.totals.orbital, angularMomentumData.totals.total)}%
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 'bold' }}>
                    Rotational: {formatPercentage(angularMomentumData.totals.rotational, angularMomentumData.totals.total)}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Solar Structure View */}
        {activeView === 'solarStructure' && (
          <div style={{ display: 'grid', gap: '2rem' }}>
            {/* Model Selector */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Solar Density Models</h2>
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setDensityModel('constant')}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: densityModel === 'constant' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Constant Density
                </button>
                <button
                  onClick={() => setDensityModel('linear')}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: densityModel === 'linear' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Linear Density
                </button>
                <button
                  onClick={() => setDensityModel('polynomial')}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: densityModel === 'polynomial' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Realistic (Polynomial)
                </button>
              </div>

              {densityModel === 'constant' && (
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: '#667eea', marginBottom: '0.75rem' }}>Constant Density Model</h3>
                  <div style={{
                    background: 'rgba(102, 126, 234, 0.1)',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem'
                  }}>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      ρ = 3M/(4πR³) = 1.41 g/cm³ (constant)
                    </div>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      I = (2/5)MR²
                    </div>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem' }}>
                      Pc = (3/8π)GM²/R⁴ ≈ GMρ/R
                    </div>
                  </div>
                  <p style={{ color: '#b0b8d4', lineHeight: '1.6' }}>
                    The simplest model assumes uniform density. The central pressure Pc must support the weight of overlying material. 
                    For a vertical column from center to surface, Pc·A ≈ (ρAR)·gavg, where gavg = (1/2)GM/R². This gives the 
                    characteristic scale Pc ~ GMρ/R, showing pressure increases with mass and density, but decreases with radius.
                  </p>
                </div>
              )}

              {densityModel === 'linear' && (
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: '#764ba2', marginBottom: '0.75rem' }}>Linear Density Model</h3>
                  <div style={{
                    background: 'rgba(118, 75, 162, 0.1)',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem'
                  }}>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      ρ(r) = ρc(1 - r/R), where ρc = 4⟨ρ⟩
                    </div>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      I = (4/15)MR² ≈ 0.27MR²
                    </div>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem' }}>
                      Pc = (8/3π)Gρc²R²
                    </div>
                  </div>
                  <p style={{ color: '#b0b8d4', lineHeight: '1.6' }}>
                    This model has density decreasing linearly from center (ρc = 4×1.41 ≈ 5.6 g/cm³) to zero at the surface. 
                    Mass continuity gives m(r) = 4πρc(r³/3 - r⁴/4R). Hydrostatic equilibrium then yields the pressure profile. 
                    The moment of inertia is smaller than constant density because more mass is concentrated centrally.
                  </p>
                </div>
              )}

              {densityModel === 'polynomial' && (
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: '#f093fb', marginBottom: '0.75rem' }}>Realistic Polynomial Model (Standard Solar Model)</h3>
                  <div style={{
                    background: 'rgba(240, 147, 251, 0.1)',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem'
                  }}>
                    <div style={{ fontFamily: 'serif', fontSize: '1rem', marginBottom: '0.5rem' }}>
                      D(x) = 519x⁴ - 1630x³ + 1844x² - 889x + 155
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#b0b8d4', marginBottom: '0.5rem' }}>
                      where x = r/R (normalized radius), D in g/cm³
                    </div>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      D(0) = 155 g/cm³ (core), D(1) ≈ -0.5 g/cm³ → 0 (surface)
                    </div>
                    <div style={{ fontFamily: 'serif', fontSize: '1.1rem' }}>
                      I ≈ 0.06MR² (from observations)
                    </div>
                  </div>
                  <p style={{ color: '#b0b8d4', lineHeight: '1.6' }}>
                    The Standard Solar Model is based on helioseismology, neutrino observations, and stellar evolution theory. 
                    The polynomial fit above approximates the actual density profile. The core density is ~110× the average (1.41 g/cm³), 
                    showing extreme central concentration due to nuclear fusion. The tiny moment of inertia (0.06MR² vs 0.4MR² for uniform) 
                    confirms that most of the Sun's mass is in the inner ~25% by radius.
                  </p>
                </div>
              )}
            </div>

            {/* Density Profile Chart */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Solar Density Profile</h2>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart 
                  data={solarDensityData} 
                  margin={{ top: 20, right: 30, left: 60, bottom: 60 }}
                  onMouseLeave={() => setSelectedRadius(0)}
                >
                  <XAxis 
                    dataKey="x" 
                    stroke="#b0b8d4"
                    label={{ value: 'Fractional Radius (r/R☉)', position: 'bottom', offset: 40, fill: '#b0b8d4' }}
                    tickFormatter={(value) => value.toFixed(1)}
                    ticks={[0, 0.2, 0.4, 0.6, 0.8, 1.0]}
                  />
                  <YAxis 
                    stroke="#b0b8d4"
                    label={{ value: 'Density (g/cm³)', angle: -90, position: 'insideLeft', fill: '#b0b8d4' }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="density" 
                    stroke="#f093fb" 
                    strokeWidth={3} 
                    dot={false}
                    activeDot={{ r: 6, stroke: '#f093fb', strokeWidth: 2, fill: '#fff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
              
              <div style={{
                marginTop: '1.5rem',
                background: 'rgba(102, 126, 234, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                borderLeft: '4px solid #667eea'
              }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', color: '#667eea' }}>
                  {selectedRadius > 0 ? `Properties at r/R☉ = ${selectedRadius.toFixed(2)}` : 'Properties at Center (r = 0)'}
                  <span style={{ fontSize: '0.85rem', color: '#b0b8d4', marginLeft: '0.5rem' }}>
                    {selectedRadius > 0 ? '(hover over chart to explore)' : '(hover over chart to explore different radii)'}
                  </span>
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr 1fr', gap: '0.75rem', fontSize: '0.9rem', marginTop: '1rem' }}>
                  <div style={{ fontWeight: 'bold', borderBottom: '2px solid rgba(255, 255, 255, 0.2)', paddingBottom: '0.5rem' }}>Property</div>
                  <div style={{ fontWeight: 'bold', borderBottom: '2px solid rgba(255, 255, 255, 0.2)', paddingBottom: '0.5rem' }}>Constant</div>
                  <div style={{ fontWeight: 'bold', borderBottom: '2px solid rgba(255, 255, 255, 0.2)', paddingBottom: '0.5rem' }}>Linear</div>
                  <div style={{ fontWeight: 'bold', borderBottom: '2px solid rgba(255, 255, 255, 0.2)', paddingBottom: '0.5rem' }}>Realistic</div>
                  
                  <div style={{ color: '#b0b8d4', paddingTop: '0.5rem' }}>Density ρ(r)</div>
                  <div style={{ paddingTop: '0.5rem' }}>
                    {selectedRadius === 0 ? '1.41 g/cm³' : '1.41 g/cm³'}
                  </div>
                  <div style={{ paddingTop: '0.5rem' }}>
                    {selectedRadius === 0 ? '5.6 g/cm³' : `${(5.6 * (1 - selectedRadius)).toFixed(2)} g/cm³`}
                  </div>
                  <div style={{ paddingTop: '0.5rem' }}>
                    {selectedRadius === 0 ? '155 g/cm³' : `${solarDensityPolynomial(selectedRadius).toFixed(2)} g/cm³`}
                  </div>
                  
                  <div style={{ color: '#b0b8d4' }}>Pressure P(r)</div>
                  <div>{formatScientific(calcPressureAtRadius('constant', sunData.mass, sunData.radius, selectedRadius))} Pa</div>
                  <div>{formatScientific(calcPressureAtRadius('linear', sunData.mass, sunData.radius, selectedRadius))} Pa</div>
                  <div>{formatScientific(calcPressureAtRadius('polynomial', sunData.mass, sunData.radius, selectedRadius))} Pa</div>
                  
                  <div style={{ color: '#b0b8d4' }}>Enclosed Mass m(r)</div>
                  <div>{(calcEnclosedMass('constant', sunData.mass, selectedRadius) / sunData.mass).toFixed(3)} M☉</div>
                  <div>{(calcEnclosedMass('linear', sunData.mass, selectedRadius) / sunData.mass).toFixed(3)} M☉</div>
                  <div>{(calcEnclosedMass('polynomial', sunData.mass, selectedRadius) / sunData.mass).toFixed(3)} M☉</div>
                  
                  <div style={{ color: '#b0b8d4', borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                    Global: ρ(0)/⟨ρ⟩
                  </div>
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>1.0</div>
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>4.0</div>
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>~110</div>
                  
                  <div style={{ color: '#b0b8d4' }}>Global: I/MR²</div>
                  <div>0.40</div>
                  <div>0.27</div>
                  <div>0.06</div>
                </div>

                <div style={{ 
                  marginTop: '1rem', 
                  padding: '0.75rem',
                  background: 'rgba(118, 75, 162, 0.1)',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  color: '#b0b8d4',
                  lineHeight: '1.5'
                }}>
                  <strong>Understanding the table:</strong><br/>
                  • <strong>ρ(r)</strong>: Density at this radius<br/>
                  • <strong>P(r)</strong>: Pressure at this radius (force per unit area supporting the weight above)<br/>
                  • <strong>m(r)</strong>: Total mass contained within radius r (this mass creates gravitational pull)<br/>
                  • <strong>Global properties</strong>: These ratios characterize the entire star structure
                </div>
              </div>
            </div>

            {/* Physical Insights */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Hydrostatic Equilibrium</h2>
              
              <div style={{
                background: 'rgba(102, 126, 234, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1rem'
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#667eea' }}>The Balance of Forces</h3>
                <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                  dP/dr = -Gm(r)ρ/r²
                </div>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  A star is held together by the competition between gravity (pulling inward) and pressure (pushing outward). 
                  At each radius r, the pressure gradient must balance the gravitational force per unit volume. For the Sun, 
                  the central pressure is about 2.5×10¹⁶ Pa (250 billion atmospheres!) to support the overlying mass.
                </p>
              </div>

              <div style={{
                background: 'rgba(118, 75, 162, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1rem'
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#764ba2' }}>Mass Distribution</h3>
                <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                  dm/dr = 4πr²ρ(r)
                </div>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  The mass continuity equation tells us how mass accumulates with radius. For the realistic polynomial model, 
                  about 50% of the Sun's mass is within the inner 25% by radius! This extreme central concentration is due 
                  to fusion reactions in the core, which require high temperature and pressure.
                </p>
              </div>

              <div style={{
                background: 'rgba(240, 147, 251, 0.1)',
                padding: '1rem',
                borderRadius: '8px'
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#f093fb' }}>Why Simple Models Fail</h3>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  Constant and linear density models are pedagogically useful but unrealistic. Real stars have:
                </p>
                <ul style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                  <li>Nuclear fusion in the core → extreme temperature and pressure gradients</li>
                  <li>Radiative and convective energy transport → complex thermal structure</li>
                  <li>Ionization states changing with depth → equation of state variations</li>
                  <li>Opacity effects → how easily photons escape determines structure</li>
                </ul>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginTop: '0.5rem' }}>
                  The polynomial model is fitted to solutions of the full stellar structure equations, which couple 
                  hydrostatic equilibrium, energy generation, energy transport, and thermodynamics.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Practice Questions View */}
        {activeView === 'questions' && (
          <div style={{ display: 'grid', gap: '2rem' }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: '#f093fb' }}>Practice Questions</h2>
              <p style={{ color: '#b0b8d4', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                Test your understanding of solar structure and angular momentum
              </p>

              {questions.map((q, idx) => (
                <div key={q.id} style={{
                  background: 'rgba(102, 126, 234, 0.05)',
                  padding: '1.25rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  border: '1px solid rgba(102, 126, 234, 0.2)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                    <div style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: '#fff',
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      flexShrink: 0
                    }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', color: '#e8eaf6' }}>
                        {q.question}
                      </h3>
                      
                      <div style={{
                        background: 'rgba(118, 75, 162, 0.1)',
                        padding: '0.75rem',
                        borderRadius: '6px',
                        marginBottom: '0.75rem',
                        borderLeft: '3px solid #764ba2'
                      }}>
                        <div style={{ fontSize: '0.85rem', color: '#b0b8d4', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Info size={16} />
                          <span><strong>Hint:</strong> {q.hint}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => toggleAnswer(q.id)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: showAnswers[q.id] ? 'rgba(240, 147, 251, 0.2)' : 'rgba(102, 126, 234, 0.2)',
                          color: '#fff',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          fontSize: '0.9rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <Calculator size={16} />
                        {showAnswers[q.id] ? 'Hide Solution' : 'Show Solution'}
                        {showAnswers[q.id] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>

                      {showAnswers[q.id] && (
                        <div style={{
                          marginTop: '1rem',
                          background: 'rgba(240, 147, 251, 0.1)',
                          padding: '1rem',
                          borderRadius: '8px',
                          borderLeft: '4px solid #f093fb'
                        }}>
                          <div style={{ fontSize: '0.95rem', fontWeight: 'bold', color: '#f093fb', marginBottom: '0.5rem' }}>
                            Answer: {q.answer}
                          </div>
                          <div style={{ fontSize: '0.9rem', color: '#b0b8d4', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                            {q.calculation}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comparison View */}
        {activeView === 'comparison' && (
          <div style={{ marginBottom: '2rem' }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Planetary Angular Momentum Comparison</h2>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={barData} margin={{ top: 20, right: 30, left: 80, bottom: 20 }}>
                  <XAxis dataKey="name" stroke="#b0b8d4" />
                  <YAxis 
                    stroke="#b0b8d4" 
                    tickFormatter={(value) => {
                      const exp = Math.floor(Math.log10(value));
                      return `10^${exp}`;
                    }}
                    scale="log"
                    domain={[1e35, 1e44]}
                  />
                  <Tooltip
                    formatter={(value) => formatScientific(value) + ' kg·m²/s'}
                    contentStyle={{
                      background: 'rgba(10, 14, 39, 0.95)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: '#e8eaf6'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="orbital" fill="#667eea" name="Orbital L" />
                  <Bar dataKey="rotational" fill="#f093fb" name="Rotational L" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Detailed Table */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              marginTop: '2rem',
              overflowX: 'auto'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Detailed Data (Model: {densityModel})</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(255, 255, 255, 0.2)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Body</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Orbital L (kg·m²/s)</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Rotational L (kg·m²/s)</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Total L (kg·m²/s)</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {angularMomentumData.planets.map((planet, idx) => (
                    <tr key={planet.name} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                      <td style={{ padding: '0.75rem', color: planet.color, fontWeight: 'bold' }}>{planet.name}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(planet.orbitalL)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(planet.rotationalL)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(planet.orbitalL + planet.rotationalL)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                        {formatPercentage(planet.orbitalL + planet.rotationalL, angularMomentumData.totals.total)}%
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    <td style={{ padding: '0.75rem', color: sunData.color, fontWeight: 'bold' }}>Sun</td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>—</td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(angularMomentumData.sun.rotationalL)}</td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(angularMomentumData.sun.rotationalL)}</td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      {formatPercentage(angularMomentumData.sun.rotationalL, angularMomentumData.totals.total)}%
                    </td>
                  </tr>
                  {angularMomentumData.oort && (
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                      <td style={{ padding: '0.75rem', color: oortData.color, fontWeight: 'bold' }}>Oort Cloud</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(angularMomentumData.oort.orbitalL)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>—</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(angularMomentumData.oort.orbitalL)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                        {formatPercentage(angularMomentumData.oort.orbitalL, angularMomentumData.totals.total)}%
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orbital Mechanics View */}
        {activeView === 'orbitalMechanics' && (
          <div style={{ display: 'grid', gap: '2rem' }}>
            {/* Orbital Velocity Chart */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Orbital Velocity vs Distance</h2>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top: 20, right: 30, left: 60, bottom: 60 }}>
                  <XAxis 
                    dataKey="distance" 
                    stroke="#b0b8d4"
                    label={{ value: 'Orbital Radius (million km)', position: 'bottom', offset: 40, fill: '#b0b8d4' }}
                    scale="log"
                    domain={[10, 10000]}
                  />
                  <YAxis 
                    dataKey="velocity"
                    stroke="#b0b8d4"
                    label={{ value: 'Orbital Velocity (km/s)', angle: -90, position: 'insideLeft', fill: '#b0b8d4' }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        const planet = angularMomentumData.planets.find(p => p.name === data.name);
                        if (planet) {
                          const r = planet.orbitRadius * 1000; // meters
                          const v = planet.orbitalVelocity; // m/s
                          const omega = v / r; // rad/s
                          
                          // Centripetal acceleration: a_c = v²/r = r·ω²
                          const centripetalAcc = v * v / r;
                          
                          // Gravitational acceleration: a_g = GM☉/r²
                          const M_sun = 1.99e30; // kg
                          const gravitationalAcc = G * M_sun / (r * r);
                          
                          // They should be equal for circular orbit
                          const ratio = centripetalAcc / gravitationalAcc;
                          
                          return (
                            <div style={{
                              background: 'rgba(10, 14, 39, 0.95)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '8px',
                              padding: '1rem',
                              color: '#e8eaf6',
                              minWidth: '280px'
                            }}>
                              <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: data.color, marginBottom: '0.75rem' }}>
                                {data.name}
                              </div>
                              <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
                                <div style={{ marginBottom: '0.5rem' }}>
                                  <strong>Orbital radius:</strong> {data.distance.toFixed(1)} × 10⁶ km
                                </div>
                                <div style={{ marginBottom: '0.5rem' }}>
                                  <strong>Orbital velocity:</strong> {data.velocity.toFixed(2)} km/s
                                </div>
                                <div style={{ marginBottom: '0.5rem' }}>
                                  <strong>Angular velocity ω:</strong> {(omega * 1e9).toFixed(3)} × 10⁻⁹ rad/s
                                </div>
                                <div style={{ 
                                  borderTop: '1px solid rgba(255, 255, 255, 0.2)', 
                                  paddingTop: '0.5rem',
                                  marginTop: '0.5rem'
                                }}>
                                  <div style={{ fontSize: '0.85rem', color: '#b0b8d4', marginBottom: '0.25rem' }}>
                                    Orbital equilibrium check:
                                  </div>
                                  <div style={{ marginBottom: '0.25rem' }}>
                                    <strong>v²/r:</strong> {centripetalAcc.toFixed(4)} m/s²
                                  </div>
                                  <div style={{ marginBottom: '0.25rem' }}>
                                    <strong>GM☉/r²:</strong> {gravitationalAcc.toFixed(4)} m/s²
                                  </div>
                                  <div style={{ 
                                    color: Math.abs(ratio - 1) < 0.01 ? '#4ade80' : '#fbbf24',
                                    fontWeight: 'bold',
                                    marginTop: '0.25rem'
                                  }}>
                                    Ratio: {ratio.toFixed(4)} {Math.abs(ratio - 1) < 0.01 ? '✓' : ''}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }
                      return null;
                    }}
                  />
                  <Scatter data={orbitalVelocityData} fill="#667eea">
                    {orbitalVelocityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              
              <div style={{
                marginTop: '1rem',
                background: 'rgba(102, 126, 234, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                borderLeft: '4px solid #667eea'
              }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: '#667eea' }}>Orbital Equilibrium Condition</h3>
                <div style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  For a stable circular orbit, the centripetal acceleration must equal the gravitational acceleration:
                  <div style={{ fontFamily: 'serif', fontSize: '1rem', margin: '0.5rem 0', color: '#e8eaf6' }}>
                    v²/r = GM☉/r²
                  </div>
                  This can also be written as: rω² = GM☉/r²  or  v² = GM☉/r
                  <br/><br/>
                  Hover over each planet to verify that these accelerations match! The ratio should be 1.000 for perfect circular orbits.
                </div>
              </div>
            </div>

            {/* Kepler's Third Law */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Deriving Orbital Velocity from Kepler's Laws</h2>
              
              <div style={{
                background: 'rgba(102, 126, 234, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1rem'
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#667eea' }}>Kepler's Third Law</h3>
                <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                  T² = (4π²/GM)r³
                </div>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  The square of the orbital period is proportional to the cube of the semi-major axis. For circular orbits, 
                  this relationship is exact. It follows from Newton's law of gravitation and the requirement for circular motion.
                </p>
              </div>

              <div style={{
                background: 'rgba(118, 75, 162, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1rem'
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#764ba2' }}>Orbital Velocity Formula</h3>
                <div style={{ fontFamily: 'serif', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                  v = 2πr/T = √(GM/r)
                </div>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  The orbital velocity decreases with distance as 1/√r. Closer planets move faster. We can derive this from 
                  the simple fact that a planet must travel the circumference 2πr in time T, giving v = 2πr/T. Alternatively, 
                  from the balance of gravitational and centripetal forces: GMm/r² = mv²/r, so v = √(GM/r).
                </p>
              </div>

              <div style={{
                background: 'rgba(240, 147, 251, 0.1)',
                padding: '1rem',
                borderRadius: '8px'
              }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#f093fb' }}>Connection to Angular Momentum</h3>
                <div style={{ fontFamily: 'serif', fontSize: '1rem', marginBottom: '0.5rem' }}>
                  L = mvr = m(2πr/T)r = 2πmr²/T
                </div>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  This is exactly our formula for orbital angular momentum! Since v = 2πr/T, we have L = mvr. 
                  Notice that L grows faster than linearly with r because both v·r and r contribute, giving the r² dependence.
                  This is why Jupiter, despite moving slowly (13 km/s), has enormous angular momentum due to its vast orbital radius.
                </p>
              </div>
            </div>

            {/* Orbital Data Table */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              overflowX: 'auto'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Orbital Mechanics Data</h2>
              <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1rem' }}>
                Data from <a href="http://hyperphysics.phy-astr.gsu.edu/hbase/Solar/soldata.html" target="_blank" rel="noopener noreferrer" style={{ color: '#667eea' }}>HyperPhysics Solar System Data</a>
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(255, 255, 255, 0.2)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Planet</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Radius (10⁶ km)</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Period (days)</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Velocity (km/s)</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Ang. Mom. (kg·m²/s)</th>
                  </tr>
                </thead>
                <tbody>
                  {angularMomentumData.planets.map((planet) => (
                    <tr key={planet.name} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                      <td style={{ padding: '0.75rem', color: planet.color, fontWeight: 'bold' }}>{planet.name}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{(planet.orbitRadius / 1e6).toFixed(1)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{planet.period.toFixed(2)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{(planet.orbitalVelocity / 1000).toFixed(2)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{formatScientific(planet.orbitalL)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              <div style={{
                marginTop: '1.5rem',
                background: 'rgba(102, 126, 234, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                borderLeft: '4px solid #667eea'
              }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: '#667eea' }}>Key Observations</h3>
                <ul style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginLeft: '1.5rem' }}>
                  <li>Mercury moves fastest at ~48 km/s (closest to Sun)</li>
                  <li>Earth orbits at ~30 km/s (the definition of 1 AU)</li>
                  <li>Jupiter, despite moving only ~13 km/s, has the most angular momentum due to its massive orbital radius</li>
                  <li>Neptune's velocity (~5 km/s) is slow, but it still has significant L due to distance</li>
                  <li>Velocity follows v ∝ 1/√r, while angular momentum follows L ∝ m·r·v ∝ m·√r</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Physics Concepts View */}
        {activeView === 'physics' && (
          <div style={{ display: 'grid', gap: '2rem' }}>
            {/* Formulas */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Angular Momentum Formulas</h2>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', color: '#667eea', marginBottom: '0.75rem' }}>Orbital Angular Momentum</h3>
                <div style={{
                  background: 'rgba(102, 126, 234, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  fontFamily: 'serif',
                  fontSize: '1.1rem',
                  marginBottom: '0.75rem'
                }}>
                  L = 2π m r² / T = mvr
                </div>
                <p style={{ color: '#b0b8d4', lineHeight: '1.6' }}>
                  Where m is mass (kg), r is orbital radius (m), T is orbital period (s), and v is orbital velocity (m/s). 
                  This represents the angular momentum of a body orbiting in a circle.
                </p>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', color: '#764ba2', marginBottom: '0.75rem' }}>Rotational Angular Momentum</h3>
                <div style={{
                  background: 'rgba(118, 75, 162, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  fontFamily: 'serif',
                  fontSize: '1.1rem',
                  marginBottom: '0.75rem'
                }}>
                  L = Iω = I(2π/T)
                </div>
                <p style={{ color: '#b0b8d4', lineHeight: '1.6' }}>
                  Where I is moment of inertia (kg·m²), ω is angular velocity (rad/s), and T is rotational period (s). 
                  For different density distributions: I = (2/5)MR² (constant), I = (4/15)MR² (linear), I ≈ 0.06MR² (realistic Sun).
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: '1.2rem', color: '#f093fb', marginBottom: '0.75rem' }}>General Form</h3>
                <div style={{
                  background: 'rgba(240, 147, 251, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  fontFamily: 'serif',
                  fontSize: '1.1rem',
                  marginBottom: '0.75rem'
                }}>
                  L = I ω
                </div>
                <p style={{ color: '#b0b8d4', lineHeight: '1.6' }}>
                  Where I is the moment of inertia and ω is angular velocity. Different shapes and density distributions have different moments of inertia 
                  (see <a href="http://hyperphysics.phy-astr.gsu.edu/hbase/mi.html#cmi" target="_blank" rel="noopener noreferrer" style={{ color: '#667eea' }}>HyperPhysics reference</a>). 
                  Angular momentum is conserved in isolated systems.
                </p>
              </div>
            </div>

            {/* Center of Mass */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Center of Mass & Rotation Axis</h2>
              
              <div style={{
                background: 'rgba(102, 126, 234, 0.1)',
                padding: '1.25rem',
                borderRadius: '8px',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Solar System Barycenter</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#667eea' }}>
                  ~{centerOfMass.sunRadii.toFixed(2)} R☉ from Sun's center
                </div>
                <div style={{ fontSize: '0.9rem', color: '#b0b8d4', marginTop: '0.5rem' }}>
                  ({(centerOfMass.distance / 1000).toExponential(2)} km)
                </div>
              </div>

              <p style={{ color: '#b0b8d4', lineHeight: '1.6', marginBottom: '1rem' }}>
                The solar system rotates about its center of mass (barycenter), not the center of the Sun. Because Jupiter is so massive, 
                the barycenter is actually outside the Sun's surface (R☉ = 695,000 km). All planets contribute to the barycenter's position, 
                which changes as planets move in their orbits.
              </p>

              <p style={{ color: '#b0b8d4', lineHeight: '1.6', marginBottom: '1rem' }}>
                The total angular momentum vector of the solar system is approximately perpendicular to the ecliptic plane (the plane of Earth's orbit). 
                This vector is conserved - it points in a fixed direction in space, defining the rotational axis of the entire system.
              </p>

              <div style={{
                background: 'rgba(118, 75, 162, 0.1)',
                padding: '1rem',
                borderRadius: '8px',
                borderLeft: '4px solid #764ba2'
              }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Precession</div>
                <p style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  The solar system's angular momentum axis does precess (slowly change direction) due to external torques from the galactic gravitational field. 
                  However, this precession is extremely slow - on the order of hundreds of millions of years. The conservation of angular momentum within 
                  the solar system remains valid on human timescales.
                </p>
              </div>
            </div>

            {/* Physical Insights */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>Physical Insights</h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{
                  background: 'rgba(102, 126, 234, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #667eea'
                }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#667eea' }}>Jupiter's Dominance</h3>
                  <p style={{ color: '#b0b8d4', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    Jupiter contains over 60% of the total angular momentum despite having less than 0.1% of the system's mass. 
                    This is because L ∝ m r², so distant massive objects contribute disproportionately. This demonstrates why 
                    orbital angular momentum dominates over rotational.
                  </p>
                </div>

                <div style={{
                  background: 'rgba(253, 184, 19, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #FDB813'
                }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#FDB813' }}>The Angular Momentum Problem</h3>
                  <p style={{ color: '#b0b8d4', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    The Sun contains 99.86% of the system's mass but less than 4% of its angular momentum. This "angular momentum problem" 
                    suggests that during formation, the collapsing gas cloud had to transfer angular momentum outward to form a compact star. 
                    Planetary formation may be a natural consequence of this process.
                  </p>
                </div>

                <div style={{
                  background: 'rgba(240, 147, 251, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #f093fb'
                }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#f093fb' }}>Conservation Principle</h3>
                  <p style={{ color: '#b0b8d4', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    Angular momentum is a conserved quantity in isolated systems. For the solar system, L remains constant unless external torques 
                    act on it. This is why the ice skater analogy works - pulling in arms (reducing r) increases rotation rate (ω) to keep L = I ω constant.
                  </p>
                </div>

                <div style={{
                  background: 'rgba(153, 153, 153, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #999999'
                }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#999' }}>Oort Cloud Contribution</h3>
                  <p style={{ color: '#b0b8d4', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    If the Oort cloud contains ~5 Earth masses at ~50,000 AU, its contribution to angular momentum could be comparable to Jupiter's. 
                    However, the Oort cloud's mass and distribution remain uncertain. This highlights how much angular momentum resides in the outer 
                    reaches of the system.
                  </p>
                </div>

                <div style={{
                  background: 'rgba(118, 75, 162, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid #764ba2'
                }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#764ba2' }}>Implications for Exoplanets</h3>
                  <p style={{ color: '#b0b8d4', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    If our solar system is typical, the angular momentum distribution suggests most single stars should have planetary systems. 
                    This prediction has been confirmed by exoplanet discoveries. Binary star systems have different dynamics, as the stellar orbital 
                    angular momentum can be enormous.
                  </p>
                </div>
              </div>
            </div>

            {/* IB Physics Connections */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f093fb' }}>IB Physics Connections</h2>
              
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={{
                  background: 'rgba(102, 126, 234, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px'
                }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: '#667eea' }}>Topic 2: Mechanics</h3>
                  <ul style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginLeft: '1.5rem' }}>
                    <li>Circular motion and centripetal force</li>
                    <li>Newton's laws applied to orbital mechanics</li>
                    <li>Conservation laws (energy and momentum)</li>
                  </ul>
                </div>

                <div style={{
                  background: 'rgba(118, 75, 162, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px'
                }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: '#764ba2' }}>Topic 6: Circular Motion & Gravitation</h3>
                  <ul style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginLeft: '1.5rem' }}>
                    <li>Angular velocity and angular momentum</li>
                    <li>Gravitational fields and orbital motion</li>
                    <li>Kepler's laws of planetary motion</li>
                    <li>Moment of inertia and rotational dynamics</li>
                  </ul>
                </div>

                <div style={{
                  background: 'rgba(240, 147, 251, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px'
                }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: '#f093fb' }}>Option D: Astrophysics</h3>
                  <ul style={{ color: '#b0b8d4', fontSize: '0.9rem', lineHeight: '1.6', marginLeft: '1.5rem' }}>
                    <li>Stellar formation and evolution</li>
                    <li>Solar system formation from nebular hypothesis</li>
                    <li>Stellar structure and hydrostatic equilibrium</li>
                    <li>Exoplanet detection and characteristics</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer style={{
          marginTop: '3rem',
          padding: '2rem',
          textAlign: 'center',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          color: '#b0b8d4',
          fontSize: '0.9rem'
        }}>
          <p style={{ marginBottom: '0.5rem' }}>
            Data sources: HyperPhysics, NASA Space Math, Standard Solar Model, Bowers & Deeming
          </p>
          <p>
            Created for IB Physics students exploring angular momentum, stellar structure, and celestial mechanics
          </p>
        </footer>
      </div>
    </div>
  );
};

export default SolarAngularMomentum;