/* NASA JPL approximate planetary positions (Table 1, 1800–2050).
   https://ssd.jpl.nasa.gov/planets/approx_pos.html */
const solarEphemeris = (() => {
  const AU_KM = 149_597_870.7;
  const DAY_MS = 86_400_000;
  const J2000 = Date.UTC(2000, 0, 1, 12);
  const RAD = Math.PI / 180;

  // Semimajor axis (AU), eccentricity, inclination, mean longitude,
  // longitude of perihelion, and longitude of the ascending node.
  // Each pair stores the values at J2000 and their rates per Julian century.
  const elements = {
    mercury: [
      [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
      [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]
    ],
    venus: [
      [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
      [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]
    ],
    earth: [
      [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
      [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]
    ],
    mars: [
      [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
      [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]
    ],
    jupiter: [
      [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
      [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]
    ],
    saturn: [
      [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
      [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]
    ],
    uranus: [
      [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503],
      [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]
    ],
    neptune: [
      [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
      [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]
    ]
  };

  // Linear prime meridian phase at J2000 and signed rotation rate (degrees/day).
  // Periodic corrections are omitted for this visualization.
  // https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc
  const rotation = {
    sun: [84.176, 14.18440],
    mercury: [329.5988, 6.1385108],
    venus: [160.20, -1.4813688],
    earth: [190.147, 360.9856235],
    mars: [176.049863, 350.891982443297],
    jupiter: [284.95, 870.5360000],
    saturn: [38.90, 810.7939024],
    uranus: [203.81, -501.1600928],
    neptune: [249.978, 541.1397757]
  };

  const degrees = value => ((value % 360) + 360) % 360;

  function orbitAt(id, days) {
    const [base, rate] = elements[id];
    const [a, e, inclination, longitude, perihelion, node] = base.map((value, index) => value + rate[index] * days / 36525);
    return { a, e, i: inclination * RAD, w: (perihelion - node) * RAD, node: node * RAD, mean: (degrees(longitude - perihelion + 180) - 180) * RAD };
  }

  function projectOrbit({ a, e, i, w, node }, eccentricAnomaly) {
    const xOrbit = a * (Math.cos(eccentricAnomaly) - e);
    const yOrbit = a * Math.sqrt(1 - e * e) * Math.sin(eccentricAnomaly);
    const xNode = xOrbit * Math.cos(w) - yOrbit * Math.sin(w);
    const yNode = xOrbit * Math.sin(w) + yOrbit * Math.cos(w);
    return {
      x: xNode * Math.cos(node) - yNode * Math.cos(i) * Math.sin(node),
      y: xNode * Math.sin(node) + yNode * Math.cos(i) * Math.cos(node),
      z: yNode * Math.sin(i)
    };
  }

  function positionAt(id, days) {
    const orbit = orbitAt(id, days);
    let anomaly = orbit.mean;
    for (let iteration = 0; iteration < 6; iteration += 1) {
      anomaly -= (anomaly - orbit.e * Math.sin(anomaly) - orbit.mean) / (1 - orbit.e * Math.cos(anomaly));
    }
    return projectOrbit(orbit, anomaly);
  }

  function snapshot(time) {
    const days = (time - J2000) / DAY_MS;
    const halfMinute = 30_000 / DAY_MS;
    return Object.fromEntries(Object.entries(rotation).map(([id, [phase, rate]]) => {
      const spin = { angle: degrees(phase + rate * days), rate: rate / 24, hours: 8640 / Math.abs(rate) };
      if (id === 'sun') return [id, { x: 0, y: 0, distance: 0, longitude: null, speed: null, spin }];
      const point = positionAt(id, days);
      const before = positionAt(id, days - halfMinute);
      const after = positionAt(id, days + halfMinute);
      return [id, {
        ...point,
        distance: Math.hypot(point.x, point.y, point.z),
        longitude: degrees(Math.atan2(point.y, point.x) / RAD),
        speed: Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z) * AU_KM / 60,
        spin
      }];
    }));
  }

  function orbitPoints(id, time) {
    const orbit = orbitAt(id, (time - J2000) / DAY_MS);
    return Array.from({ length: 96 }, (_, index) => projectOrbit(orbit, index * 2 * Math.PI / 96));
  }

  return { snapshot, orbitPoints };
})();
