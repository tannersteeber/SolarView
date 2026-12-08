(() => {
  'use strict';

  const AU_KM = 149_597_870.7;
  const ORBIT_TILT = 0.48;
  const OUTER_ORBIT = 420;
  const MAX_ZOOM = 20;
  const MIN_ZOOM = 0.5;
  const TAU = 2 * Math.PI;
  const SPEEDS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10];
  const sun = {
    id: 'sun', name: 'Sun', type: 'Star', color: '#ffae51', diameter: 1_391_400, temperature: 5500, gravity: 274,
    description: 'The Sun is a star made of hot plasma. Fusion in its core supplies the light and heat that reach the planets.'
  };
  const planets = [
    {
      id: 'mercury', name: 'Mercury', type: 'Terrestrial planet', order: '1st',
      diameter: 4879, distance: 57_900_000, period: 88, temperature: 167, moons: 0, gravity: 3.7,
      color: '#c6b8ae', orbit: 64, marker: 8, phase: -148,
      description: 'The smallest planet has a cratered surface and completes an orbit in just 88 Earth days.'
    },
    {
      id: 'venus', name: 'Venus', type: 'Terrestrial planet', order: '2nd',
      diameter: 12104, distance: 108_200_000, period: 224.7, temperature: 464, moons: 0, gravity: 8.9,
      color: '#e6b984', orbit: 101, marker: 11, phase: -58,
      description: 'Venus is the hottest planet. Its thick atmosphere traps heat in a runaway greenhouse effect.'
    },
    {
      id: 'earth', name: 'Earth', type: 'Terrestrial planet', order: '3rd',
      diameter: 12742, distance: 149_600_000, period: 365.2, temperature: 15, moons: 1, gravity: 9.8,
      color: '#62aaff', orbit: 143, marker: 14, phase: 42,
      description: 'Earth is the only world known to support life. Liquid oceans cover most of its surface.'
    },
    {
      id: 'mars', name: 'Mars', type: 'Terrestrial planet', order: '4th',
      diameter: 6779, distance: 228_000_000, period: 687, temperature: -65, moons: 2, gravity: 3.7,
      color: '#f89c70', orbit: 188, marker: 10, phase: 123,
      description: 'Iron-rich dust gives Mars its reddish color. The planet is home to Olympus Mons, the largest volcano in the solar system.'
    },
    {
      id: 'jupiter', name: 'Jupiter', type: 'Gas giant', order: '5th',
      diameter: 139822, distance: 778_500_000, period: 4331, temperature: -110, moons: 95, gravity: 23.1,
      color: '#dfad8a', orbit: 246, marker: 25, phase: -131,
      description: 'The largest planet has bands of clouds and a Great Red Spot, a storm wider than Earth.'
    },
    {
      id: 'saturn', name: 'Saturn', type: 'Gas giant', order: '6th',
      diameter: 116464, distance: 1_432_000_000, period: 10747, temperature: -140, moons: 274, gravity: 9,
      color: '#e8c791', orbit: 303, marker: 18, phase: -31,
      description: 'Saturn’s rings are made primarily of water ice, from tiny grains to chunks as big as mountains.'
    },
    {
      id: 'uranus', name: 'Uranus', type: 'Ice giant', order: '7th',
      diameter: 50724, distance: 2_867_000_000, period: 30589, temperature: -195, moons: 28, gravity: 8.7,
      color: '#9bd6dc', orbit: 361, marker: 14, phase: 152,
      description: 'Uranus rotates on its side, giving it long, extreme seasons during its 84-Earth-year orbit.'
    },
    {
      id: 'neptune', name: 'Neptune', type: 'Ice giant', order: '8th',
      diameter: 49244, distance: 4_515_000_000, period: 59800, temperature: -200, moons: 16, gravity: 11,
      color: '#729afa', orbit: OUTER_ORBIT, marker: 14, phase: 22,
      description: 'The most distant planet is dark and cold. Its winds are the fastest in the solar system.'
    }
  ];
  const bodies = [sun, ...planets];
  const byId = new Map(bodies.map(planet => [planet.id, planet]));
  const furthestDistance = planets.at(-1).distance;
  const worldUnitsPerAu = AU_KM * OUTER_ORBIT / furthestDistance;
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const format = value => number.format(value);
  const bundledImages = JSON.parse(document.getElementById('bundledImages')?.textContent ?? '{}');
  const imagePath = planet => bundledImages[planet.id] ?? `assets/${planet.id}.webp`;
  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
  const isRinged = planet => planet.id === 'saturn';
  const metrics = [
    { label: 'Mean diameter', icon: 'ruler', value: p => `${format(p.diameter)} km` },
    {
      label: 'Distance from Sun', icon: 'distance',
      value: p => `${format(p.distance / 1_000_000)}M km`,
      compare: p => `${format(p.distance / AU_KM)} AU`
    },
    { label: 'Orbital period', icon: 'clock', value: p => `${format(p.period)} days` },
    { label: 'Known moons', icon: 'moon', value: p => format(p.moons) },
    { label: 'Mean temperature', icon: 'temperature', value: p => `${String(p.temperature).replace('-', '−')} °C` },
    { label: 'Gravity', icon: 'gravity', value: p => `${format(p.gravity)} m/s²` }
  ];
  const sunMetrics = [
    metrics[0],
    { label: 'Surface temperature', icon: 'temperature', value: p => `${format(p.temperature)} °C` },
    { label: 'Rotation period', icon: 'clock', value: () => '≈25.4 days' },
    metrics[5],
    { label: 'System mass', icon: 'gravity', value: () => '≈99.8%' },
    { label: 'Light to Earth', icon: 'distance', value: () => '≈8 min 20 s' }
  ];

  const $ = id => document.getElementById(id);
  const space = $('space');
  const orbitLayer = $('mapOrbits');
  const sunLayer = $('mapSun');
  const markerLayer = $('mapPlanets');
  const profileImage = $('profileImage');
  const planetList = $('planetList');
  const chart = $('compareCharts');
  const table = $('compareTable');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stackedLayout = matchMedia('(max-width: 800px)');
  const horizontalMapTools = matchMedia('(max-width: 480px)');
  const camera = { x: 0, y: 0, zoom: 1, following: null };
  const map = { width: 0, height: 0, centerX: 0, centerY: 0, fit: 1, toScale: false, labels: true, sun: true };
  const clock = { playing: !reducedMotion.matches, speed: 1, days: 0, lastFrame: null, frame: null };
  const live = { enabled: false, reading: null, interval: null, orbitDate: null };
  const liveRows = new Map();
  const profileReadouts = [];
  const realTimeMetrics = {
    distance: { label: 'Distance now', icon: 'distance', live: true, value: p => `${format(live.reading[p.id].distance)} AU` },
    speed: { label: 'Orbital speed', icon: 'orbit', live: true, value: p => `${format(live.reading[p.id].speed)} km/s` },
    spin: { label: 'Spin period', icon: 'clock', live: true, value: p => formatSpinPeriod(live.reading[p.id].spin.hours) },
    angle: { label: 'Spin angle now', icon: 'clock', live: true, value: p => `${format(live.reading[p.id].spin.angle)}°` }
  };
  const markers = new Map();
  const pointers = new Map();
  let selected = byId.get('earth');
  let page = 'explore';
  let drag = null;
  let suppressClickUntil = 0;

  function svgElement(tag, attributes = {}, parent = null) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    setAttributes(node, attributes);
    if (parent) parent.append(node);
    return node;
  }

  function setAttributes(node, attributes) {
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  }

  function icon(name) {
    const svg = svgElement('svg', { class: 'icon', 'aria-hidden': 'true' });
    svgElement('use', { href: `#icon-${name}` }, svg);
    return svg;
  }

  function element(tag, className, content) {
    const node = document.createElement(tag);
    node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function setPortrait(image, planet) {
    image.src = imagePath(planet);
    image.classList.toggle('is-ringed', isRinged(planet));
  }

  function setPressed(button, pressed) {
    button.setAttribute('aria-pressed', String(pressed));
  }

  function addBodyCard(body) {
    const card = element('button', 'planet-card');
    card.type = 'button';
    card.dataset.planet = body.id;
    card.setAttribute('aria-controls', 'infoPanel');
    card.addEventListener('click', event => {
      selectPlanet(body);
      if (event.pointerType === 'touch') reveal($('infoPanel'));
    });
    const art = element('span', 'planet-card-art');
    const image = document.createElement('img');
    image.alt = '';
    image.width = 33;
    image.height = 33;
    setPortrait(image, body);
    art.append(image);
    const copy = document.createElement('span');
    const subtitle = body === sun ? 'Star' : `${(body.distance / AU_KM).toFixed(2)} AU`;
    copy.append(element('span', 'planet-card-name', body.name), element('span', 'planet-card-distance', subtitle));
    card.append(art, copy);
    planetList.append(card);
    return card;
  }

  function bindMapMarker(group, body) {
    group.addEventListener('click', event => {
      if (performance.now() < suppressClickUntil) return;
      selectPlanet(body);
      if (event.pointerType === 'touch') reveal($('infoPanel'));
    });
    group.addEventListener('dblclick', event => {
      event.stopPropagation();
      selectPlanet(body);
      focusPlanet();
    });
    group.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.code !== 'Space') return;
      event.preventDefault();
      event.stopPropagation();
      selectPlanet(body);
    });
  }

  function createMap() {
    const defs = svgElement('defs');
    space.prepend(defs);
    const halo = svgElement('radialGradient', { id: 'sunHalo' }, defs);
    svgElement('stop', { offset: '.18', 'stop-color': '#ffac47', 'stop-opacity': '.58' }, halo);
    svgElement('stop', { offset: '.49', 'stop-color': '#ff7b27', 'stop-opacity': '.24' }, halo);
    svgElement('stop', { offset: '1', 'stop-color': '#ff7b27', 'stop-opacity': '0' }, halo);

    const belt = svgElement('g', { id: 'asteroidBelt' }, orbitLayer);
    for (let index = 0; index < 150; index += 1) {
      const angle = index * 2.39996;
      const radius = 208 + (index * 17 % 47) / 3.1;
      svgElement('circle', {
        cx: Math.cos(angle) * radius, cy: Math.sin(angle) * radius * ORBIT_TILT,
        r: 0.45 + (index % 5) * 0.12, class: 'asteroid'
      }, belt);
    }

    svgElement('circle', { id: 'sunGlow', class: 'sun-halo' }, sunLayer);
    svgElement('circle', { id: 'sunTarget', class: 'planet-target' }, sunLayer);
    svgElement('image', { id: 'sunPortrait', href: imagePath(sun), class: 'planet-portrait' }, sunLayer);
    svgElement('circle', { id: 'sunRing', class: 'marker-ring' }, sunLayer);
    svgElement('line', { id: 'sunSpin', class: 'spin-hand' }, sunLayer);
    svgElement('text', { id: 'sunLabel', class: 'sun-label' }, sunLayer).textContent = 'Sun';
    bindMapMarker(sunLayer, sun);
    markers.set(sun.id, { group: sunLayer, card: addBodyCard(sun) });

    for (const planet of planets) {
      const orbitGroup = svgElement('g', {}, orbitLayer);
      const orbit = svgElement('ellipse', { class: 'orbit', 'vector-effect': 'non-scaling-stroke' }, orbitGroup);
      const path = svgElement('path', { class: 'live-orbit', 'vector-effect': 'non-scaling-stroke' }, orbitGroup);
      const group = svgElement('g', {
        class: 'planet-marker', role: 'button', tabindex: 0,
        'aria-label': planet.name, 'aria-pressed': 'false', 'aria-controls': 'infoPanel', 'data-planet': planet.id
      }, markerLayer);
      group.style.setProperty('--planet-color', planet.color);
      const target = svgElement('circle', { class: 'planet-target' }, group);
      const portrait = svgElement('image', { class: 'planet-portrait', href: imagePath(planet) }, group);
      const pin = svgElement('circle', { class: 'planet-pin' }, group);
      const ring = svgElement('circle', { class: 'marker-ring' }, group);
      const spin = svgElement('line', { class: 'spin-hand' }, group);
      const labelGroup = svgElement('g', { class: 'label-group' }, group);
      const labelWidth = 20 + planet.name.length * 7;
      svgElement('rect', { class: 'map-label-box', x: -labelWidth / 2, y: -10, width: labelWidth, height: 20 }, labelGroup);
      svgElement('text', { class: 'map-label' }, labelGroup).textContent = planet.name;

      bindMapMarker(group, planet);
      const card = addBodyCard(planet);
      markers.set(planet.id, { orbitGroup, orbit, path, group, target, portrait, pin, ring, spin, labelGroup, labelWidth, card });

      $('planetA').add(new Option(planet.name, planet.id));
      $('planetB').add(new Option(planet.name, planet.id));
    }
  }

  function renderProfile() {
    const starSelected = selected === sun;
    $('profileHero').style.setProperty('--planet-color', selected.color);
    setPortrait(profileImage, selected);
    $('profileLabel').textContent = starSelected ? 'Star profile' : 'Planet profile';
    $('planetType').textContent = selected.type;
    $('infoTitle').textContent = selected.name;
    $('planetOrder').textContent = starSelected ? 'Center of the solar system' : `${selected.order} planet from the Sun`;
    $('planetDescription').textContent = selected.description;
    $('comparePlanet').hidden = starSelected;
    $('infoPanel').classList.toggle('star-profile', starSelected);
    let displayedMetrics = starSelected ? sunMetrics : metrics;
    if (live.enabled) {
      displayedMetrics = starSelected
        ? [sunMetrics[0], sunMetrics[1], realTimeMetrics.spin, realTimeMetrics.angle, sunMetrics[4], sunMetrics[5]]
        : [metrics[0], realTimeMetrics.distance, realTimeMetrics.speed, metrics[3], realTimeMetrics.spin, realTimeMetrics.angle];
    }
    profileReadouts.length = 0;
    $('facts').replaceChildren(...displayedMetrics.map(metric => {
      const item = element('div', 'fact');
      const term = document.createElement('dt');
      term.append(icon(metric.icon), metric.label);
      const value = document.createElement('dd');
      value.textContent = metric.value(selected);
      if (metric.compare) value.title = metric.compare(selected);
      if (metric.live) profileReadouts.push({ node: value, value: metric.value });
      item.append(term, value);
      return item;
    }));

    for (const [id, marker] of markers) {
      const active = id === selected.id;
      setPressed(marker.card, active);
      setPressed(marker.group, active);
      marker.group.classList.toggle('is-selected', active);
      marker.orbitGroup?.classList.toggle('is-selected', active);
    }

    const activeMarker = markers.get(selected.id);
    if (activeMarker.orbitGroup) orbitLayer.append(activeMarker.orbitGroup);
    updateFocusButton();
  }

  function selectPlanet(planet) {
    if (selected === planet) return;
    const tracking = Boolean(camera.following);
    selected = planet;
    if (tracking) camera.following = planet;
    renderProfile();
    renderMap();
    $('selectionStatus').textContent = `${planet.name} selected`;
  }

  function browsePlanets(offset) {
    const index = bodies.indexOf(selected) + offset + bodies.length;
    selectPlanet(bodies[index % bodies.length]);
  }

  function reveal(section) {
    if (stackedLayout.matches) {
      section.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
  }

  function radiusFor(planet) {
    return map.toScale ? planet.distance / furthestDistance * OUTER_ORBIT : planet.orbit;
  }

  function planetPosition(planet) {
    if (planet === sun) return { x: 0, y: 0 };
    if (live.enabled) return projectLivePoint(live.reading[planet.id]);
    const phase = planet.phase * Math.PI / 180 - clock.days / planet.period * TAU;
    const radius = radiusFor(planet);
    return { x: Math.cos(phase) * radius, y: Math.sin(phase) * radius * ORBIT_TILT };
  }

  function projectLivePoint({ x, y }) {
    return { x: x * worldUnitsPerAu, y: -y * worldUnitsPerAu * ORBIT_TILT };
  }

  function updateOrbits() {
    for (const planet of planets) {
      const radius = radiusFor(planet);
      setAttributes(markers.get(planet.id).orbit, { rx: radius, ry: radius * ORBIT_TILT });
    }
    $('asteroidBelt').style.display = map.toScale ? 'none' : '';
  }

  function project(point, scale) {
    return {
      x: map.centerX + (point.x - camera.x) * scale,
      y: map.centerY + (point.y - camera.y) * scale
    };
  }

  function sizeImage(image, diameter) {
    setAttributes(image, { x: -diameter / 2, y: -diameter / 2, width: diameter, height: diameter });
  }

  function positionSpinHand(hand, body, radius) {
    if (!live.enabled) return;
    setAttributes(hand, {
      y1: -radius - 2, y2: -radius - 6,
      transform: `rotate(${-live.reading[body.id].spin.angle})`
    });
  }

  function placeLabels(positions, sunX, sunY, sunRadius) {
    if (!map.labels) return;
    const toolBounds = horizontalMapTools.matches
      ? { left: map.width - 115, right: map.width, top: 0, bottom: 48 }
      : { left: map.width - 54, right: map.width, top: map.height - 165, bottom: map.height };
    const occupied = [
      toolBounds,
      { left: 0, right: map.width, top: map.height - 31, bottom: map.height }
    ];
    if (map.sun) {
      occupied.push({
        left: sunX - sunRadius - 4, right: sunX + sunRadius + 4,
        top: sunY - sunRadius - 2, bottom: sunY + sunRadius + 22
      });
    }
    for (const position of positions) {
      const radius = position.radius + 2;
      occupied.push({
        left: position.x - radius, right: position.x + radius,
        top: position.y - radius, bottom: position.y + radius
      });
    }
    const selectedIndex = positions.findIndex(position => position.planet === selected);
    positions.unshift(...positions.splice(selectedIndex, 1));

    for (const { x, y, radius, marker } of positions) {
      const halfWidth = marker.labelWidth / 2;
      const candidates = [
        [0, radius + 14],
        [0, -radius - 14],
        [radius + halfWidth + 4, 0],
        [-radius - halfWidth - 4, 0]
      ];
      const offset = candidates.find(([dx, dy]) => {
        const left = x + dx - halfWidth;
        const right = x + dx + halfWidth;
        const top = y + dy - 10;
        const bottom = y + dy + 10;
        return left >= 3 && right <= map.width - 3 && top >= 2
          && !occupied.some(box => left < box.right && right > box.left && top < box.bottom && bottom > box.top);
      });
      marker.labelGroup.style.display = offset ? '' : 'none';
      if (!offset) continue;
      const [dx, dy] = offset;
      marker.labelGroup.setAttribute('transform', `translate(${dx} ${dy})`);
      occupied.push({ left: x + dx - halfWidth - 2, right: x + dx + halfWidth + 2, top: y + dy - 10, bottom: y + dy + 10 });
    }
  }

  function renderMap() {
    if (!map.width || !map.height) return;
    if (camera.following) {
      const center = planetPosition(camera.following);
      camera.x = center.x;
      camera.y = center.y;
    }
    const scale = map.fit * camera.zoom;
    const origin = project({ x: 0, y: 0 }, scale);
    const markerScale = clamp(map.fit, 0.64, 1.08) * clamp(Math.sqrt(camera.zoom), 0.76, 2.4);
    orbitLayer.setAttribute('transform', `translate(${origin.x} ${origin.y}) scale(${scale})`);
    sunLayer.setAttribute('transform', `translate(${origin.x} ${origin.y})`);
    const sunRadius = map.toScale ? 8 * markerScale : 30 * markerScale;
    $('sunGlow').setAttribute('r', sunRadius * 2.65);
    sizeImage($('sunPortrait'), sunRadius * 2.15);
    $('sunTarget').setAttribute('r', Math.max(11, sunRadius + 2));
    $('sunRing').setAttribute('r', sunRadius + 5);
    positionSpinHand($('sunSpin'), sun, sunRadius);
    $('sunLabel').setAttribute('y', sunRadius + 12);
    const sunOnScreen = origin.x >= 0 && origin.x <= map.width && origin.y >= 0 && origin.y <= map.height;
    sunLayer.setAttribute('tabindex', map.sun && sunOnScreen ? '0' : '-1');

    const positions = [];
    for (const planet of planets) {
      const marker = markers.get(planet.id);
      const position = project(planetPosition(planet), scale);
      const radius = map.toScale ? 3.6 * markerScale : planet.marker * markerScale;
      const visible = position.x >= -radius && position.x <= map.width + radius
        && position.y >= -radius && position.y <= map.height + radius;

      marker.group.setAttribute('transform', `translate(${position.x} ${position.y})`);
      marker.group.setAttribute('tabindex', visible ? '0' : '-1');
      marker.target.setAttribute('r', map.toScale ? radius + 1 : Math.max(13, radius + 4));
      marker.pin.setAttribute('r', radius);
      marker.ring.setAttribute('r', radius + 5);
      positionSpinHand(marker.spin, planet, radius);
      marker.pin.style.display = map.toScale ? '' : 'none';
      marker.portrait.style.display = map.toScale ? 'none' : '';
      sizeImage(marker.portrait, radius * (isRinged(planet) ? 3.57 : 2.15));
      positions.push({ ...position, planet, marker, radius });
    }
    placeLabels(positions, origin.x, origin.y, sunRadius);
  }

  function resizeMap(width, height) {
    if (!width || !height) return;
    map.width = width;
    map.height = height;
    const narrow = width < 500;
    map.centerX = width / 2 - (narrow ? 14 : 0);
    map.centerY = height / 2 - 9;
    map.fit = Math.min((width - (narrow ? 72 : 52)) / (OUTER_ORBIT * 2), (height - 65) / (OUTER_ORBIT * 2 * ORBIT_TILT));
    space.setAttribute('viewBox', `0 0 ${width} ${height}`);
    renderMap();
  }

  function changeScale(toScale) {
    if (toScale === map.toScale) return;
    map.toScale = toScale;
    setPressed($('diagramScale'), !toScale);
    setPressed($('distanceScale'), toScale);
    $('toggleLive').hidden = !toScale;
    if (!toScale && live.enabled) setLive(false);
    updateScaleNote();
    updateOrbits();
    resetView();
  }

  function updateScaleNote() {
    $('scaleNote').textContent = live.enabled ? 'Estimated live positions · enlarged markers'
      : map.toScale ? 'Orbital distances to scale · markers enlarged'
        : 'Sizes and distances are exaggerated';
  }

  function setSunVisibility(visible) {
    map.sun = visible;
    setPressed($('toggleSun'), visible);
    sunLayer.style.display = visible ? '' : 'none';
  }

  function updateFocusButton() {
    const active = Boolean(camera.following);
    setPressed($('focusPlanet'), active);
    $('focusPlanet').querySelector('span').textContent = selected === sun
      ? active ? 'Centered on Sun' : 'Focus Sun'
      : active ? 'Following planet' : 'Focus planet';
  }

  function updateZoom() {
    $('zoomVal').textContent = `${format(camera.zoom)}×`;
    $('zoomIn').disabled = camera.zoom >= MAX_ZOOM;
    $('zoomOut').disabled = camera.zoom <= MIN_ZOOM;
  }

  function resetView() {
    Object.assign(camera, { x: 0, y: 0, zoom: 1, following: null });
    updateFocusButton();
    updateZoom();
    renderMap();
  }

  function focusPlanet() {
    camera.following = selected;
    if (selected === sun) setSunVisibility(true);
    const closeup = map.toScale && selected !== sun ? Math.min(12, 100 / radiusFor(selected)) : 0;
    camera.zoom = Math.max(camera.zoom, 2.75, closeup);
    updateFocusButton();
    updateZoom();
    renderMap();
  }

  function stopFollowing() {
    if (!camera.following) return;
    camera.following = null;
    updateFocusButton();
  }

  function setCameraPosition(x, y) {
    camera.x = clamp(x, -OUTER_ORBIT - 55, OUTER_ORBIT + 55);
    const verticalLimit = OUTER_ORBIT * ORBIT_TILT + 55;
    camera.y = clamp(y, -verticalLimit, verticalLimit);
  }

  function zoomAt(nextZoom, x = map.centerX, y = map.centerY, keepFollowing = true) {
    const zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    if (zoom === camera.zoom) return;
    const reciprocal = 1 / (map.fit * camera.zoom) - 1 / (map.fit * zoom);
    if (!keepFollowing) stopFollowing();
    setCameraPosition(
      camera.x + (x - map.centerX) * reciprocal,
      camera.y + (y - map.centerY) * reciprocal
    );
    camera.zoom = zoom;
    updateZoom();
    renderMap();
  }

  function localPoint(event) {
    const bounds = space.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function gesture(points) {
    const [start, end] = points.values();
    if (!end) return { ...start, distance: 0 };
    return { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, distance: Math.hypot(end.x - start.x, end.y - start.y) };
  }

  function beginDrag(event) {
    if (event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, localPoint(event));
    const start = gesture(pointers);
    drag = { start, x: camera.x, y: camera.y, zoom: camera.zoom, moved: pointers.size === 2 };
    if (pointers.size === 2) {
      for (const pointerId of pointers.keys()) space.setPointerCapture(pointerId);
    }
  }

  function moveDrag(event) {
    if (!drag || !pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, localPoint(event));
    const current = gesture(pointers);
    if (!drag.moved && Math.hypot(current.x - drag.start.x, current.y - drag.start.y) < 5) return;
    if (!space.hasPointerCapture(event.pointerId)) space.setPointerCapture(event.pointerId);
    drag.moved = true;
    space.classList.add('is-dragging');
    stopFollowing();
    const oldScale = map.fit * drag.zoom;
    const ratio = drag.start.distance > 0 ? current.distance / drag.start.distance : 1;
    camera.zoom = clamp(drag.zoom * ratio, MIN_ZOOM, MAX_ZOOM);
    const scale = map.fit * camera.zoom;
    setCameraPosition(
      drag.x + (drag.start.x - map.centerX) / oldScale - (current.x - map.centerX) / scale,
      drag.y + (drag.start.y - map.centerY) / oldScale - (current.y - map.centerY) / scale
    );
    updateZoom();
    renderMap();
  }

  function endDrag(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (drag?.moved) suppressClickUntil = performance.now() + 250;
    if (pointers.size) {
      drag = { start: gesture(pointers), x: camera.x, y: camera.y, zoom: camera.zoom, moved: true };
      return;
    }
    drag = null;
    space.classList.remove('is-dragging');
  }

  function syncPlayback() {
    const mapVisible = page === 'explore' && !document.hidden;
    const active = clock.playing && mapVisible && !live.enabled;
    if (active && clock.frame === null) clock.frame = requestAnimationFrame(tick);
    if (!active && clock.frame !== null) {
      cancelAnimationFrame(clock.frame);
      clock.frame = null;
      clock.lastFrame = null;
    }
    if (mapVisible && live.enabled && live.interval === null) {
      refreshLive();
      live.interval = setInterval(refreshLive, 1000);
    } else if ((!mapVisible || !live.enabled) && live.interval !== null) {
      clearInterval(live.interval);
      live.interval = null;
    }
  }

  function tick(now) {
    if (clock.lastFrame !== null) clock.days += Math.min((now - clock.lastFrame) / 1000, 0.1) * 3 * clock.speed;
    clock.lastFrame = now;
    renderMap();
    clock.frame = requestAnimationFrame(tick);
  }

  function setPlayback(playing) {
    clock.playing = playing;
    const button = $('playPause');
    button.querySelector('span').textContent = playing ? 'Pause' : 'Play';
    button.querySelector('use').setAttribute('href', playing ? '#icon-pause' : '#icon-play');
    syncPlayback();
  }

  function createLiveTable() {
    for (const body of bodies) {
      const row = $('liveRows').insertRow();
      const cell = document.createElement('th');
      cell.scope = 'row';
      cell.textContent = body.name;
      row.append(cell);
      liveRows.set(body.id, Array.from({ length: 5 }, () => row.insertCell()));
    }
  }

  function formatSpinPeriod(hours) {
    return hours >= 48 ? `${format(hours / 24)} days` : `${format(hours)} h`;
  }

  function refreshLive() {
    const now = Date.now();
    const date = new Date(now).toISOString();
    const orbitDate = date.slice(0, 10);
    live.reading = solarEphemeris.snapshot(now);
    if (orbitDate !== live.orbitDate) {
      live.orbitDate = orbitDate;
      for (const planet of planets) {
        const points = solarEphemeris.orbitPoints(planet.id, now).map(projectLivePoint);
        const path = points.map(({ x, y }) => `${x.toFixed(4)},${y.toFixed(4)}`).join(' L');
        markers.get(planet.id).path.setAttribute('d', `M${path} Z`);
      }
    }

    $('liveTime').dateTime = date;
    $('liveTime').textContent = `${date.slice(11, 19)} UTC`;
    $('liveTime').title = date.slice(0, 10);
    for (const [id, cells] of liveRows) {
      const { distance, longitude, speed, spin } = live.reading[id];
      const numbers = [
        `${format(distance)} AU`,
        longitude === null ? '—' : `${format(longitude)}°`,
        speed === null ? '—' : `${format(speed)} km/s`,
        `${format(spin.rate).replace('-', '−')}°/h`,
        `${format(spin.angle)}°`
      ];
      cells.forEach((cell, index) => { cell.textContent = numbers[index]; });
    }
    for (const readout of profileReadouts) readout.node.textContent = readout.value(selected);
    renderMap();
  }

  function setLive(enabled) {
    live.enabled = enabled;
    setPressed($('toggleLive'), enabled);
    space.classList.toggle('is-live', enabled);
    $('playPause').hidden = enabled;
    $('simSpeedControl').hidden = enabled;
    $('liveTime').hidden = !enabled;
    $('liveData').hidden = !enabled;
    updateScaleNote();
    if (enabled && !live.reading) refreshLive();
    renderProfile();
    syncPlayback();
    renderMap();
  }

  function selectedPair() {
    return [byId.get($('planetA').value), byId.get($('planetB').value)];
  }

  function renderComparison(first, second) {
    const largest = Math.max(first.diameter, second.diameter);
    const ordered = [first, second];
    for (const [index, key] of ['A', 'B'].entries()) {
      const planet = ordered[index];
      const other = ordered[1 - index];
      const picker = $('planet' + key);
      $('picker' + key).style.setProperty('--planet-color', planet.color);
      $('type' + key).textContent = planet.type;
      setPortrait($('image' + key), planet);
      for (const option of picker.options) option.disabled = option.value === other.id;
      picker.value = planet.id;
    }

    chart.replaceChildren(...ordered.map(planet => {
      const figure = element('figure', 'comparison-planet');
      const body = element('div', 'comparison-body');
      const image = document.createElement('img');
      image.alt = '';
      setPortrait(image, planet);
      const globeRatio = isRinged(planet) ? 0.56 : 0.93;
      image.style.setProperty('--body-ratio', planet.diameter / largest / globeRatio);
      image.style.setProperty('--body-padding', `${(1 - globeRatio) * 50}%`);
      body.append(image);
      const caption = document.createElement('figcaption');
      caption.append(planet.name, element('small', '', `${format(planet.diameter)} km`));
      figure.append(body, caption);
      return figure;
    }));

    const [bigger, smaller] = [...ordered].sort((a, b) => b.diameter - a.diameter);
    $('diameterSummary').textContent = `${bigger.name} is ${format(bigger.diameter / smaller.diameter)} times as wide as ${smaller.name}.`;

    const head = document.createElement('thead');
    const headerRow = head.insertRow();
    for (const label of ['Property', first.name, second.name]) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headerRow.append(cell);
    }
    const tbody = document.createElement('tbody');
    for (const metric of metrics) {
      const row = tbody.insertRow();
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = metric.label;
      row.append(label);
      for (const planet of ordered) row.insertCell().textContent = (metric.compare ?? metric.value)(planet);
    }
    table.replaceChildren(head, tbody);
  }

  function route(focusHeading = false) {
    const hash = location.hash;
    if (hash && hash !== '#explore' && hash !== '#compare') return;
    page = hash === '#compare' ? 'compare' : 'explore';
    const compare = page === 'compare';
    $('explorePage').hidden = compare;
    $('comparePage').hidden = !compare;
    $('exploreLink').removeAttribute('aria-current');
    $('compareLink').removeAttribute('aria-current');
    $(compare ? 'compareLink' : 'exploreLink').setAttribute('aria-current', 'page');
    if (focusHeading) $(compare ? 'compareTitle' : 'exploreTitle').focus();
    syncPlayback();
  }

  createMap();
  createLiveTable();
  updateOrbits();
  renderProfile();
  updateZoom();
  renderComparison(byId.get('earth'), byId.get('mars'));
  route();
  setPlayback(clock.playing);

  new ResizeObserver(([entry]) => resizeMap(entry.contentRect.width, entry.contentRect.height)).observe($('mapStage'));
  $('diagramScale').addEventListener('click', () => changeScale(false));
  $('distanceScale').addEventListener('click', () => changeScale(true));
  $('toggleLive').addEventListener('click', () => setLive(!live.enabled));
  $('playPause').addEventListener('click', () => setPlayback(!clock.playing));
  $('speed').addEventListener('input', event => {
    clock.speed = SPEEDS[Number(event.target.value)];
    $('speedVal').textContent = `${format(clock.speed)}×`;
    event.target.setAttribute('aria-valuetext', `${format(clock.speed)} times`);
  });
  $('toggleSun').addEventListener('click', () => {
    setSunVisibility(!map.sun);
    renderMap();
  });
  $('toggleLabels').addEventListener('click', () => {
    map.labels = !map.labels;
    setPressed($('toggleLabels'), map.labels);
    space.classList.toggle('labels-hidden', !map.labels);
    renderMap();
  });
  $('zoomIn').addEventListener('click', () => zoomAt(camera.zoom * 1.35));
  $('zoomOut').addEventListener('click', () => zoomAt(camera.zoom / 1.35));
  $('resetView').addEventListener('click', resetView);
  $('previousPlanet').addEventListener('click', () => browsePlanets(-1));
  $('nextPlanet').addEventListener('click', () => browsePlanets(1));
  $('focusPlanet').addEventListener('click', () => {
    if (camera.following) stopFollowing();
    else {
      focusPlanet();
      reveal($('mapStage'));
    }
  });

  space.addEventListener('pointerdown', beginDrag);
  space.addEventListener('pointermove', moveDrag);
  space.addEventListener('pointerup', endDrag);
  space.addEventListener('pointercancel', endDrag);
  space.addEventListener('lostpointercapture', endDrag);
  space.addEventListener('pointerleave', event => {
    if (!space.hasPointerCapture(event.pointerId) && event.pointerType !== 'touch') endDrag(event);
  });
  space.addEventListener('dblclick', resetView);
  space.addEventListener('wheel', event => {
    event.preventDefault();
    const point = localPoint(event);
    const units = [1, 16, map.height][event.deltaMode] ?? 1;
    zoomAt(camera.zoom * Math.exp(-event.deltaY * units * 0.002), point.x, point.y, false);
  }, { passive: false });
  space.addEventListener('keydown', event => {
    if (event.target !== space) return;
    const step = 42 / (map.fit * camera.zoom);
    const movement = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (movement[event.key]) {
      stopFollowing();
      const [dx, dy] = movement[event.key];
      setCameraPosition(camera.x + dx, camera.y + dy);
      renderMap();
    } else if (event.key === '+' || event.key === '=') zoomAt(camera.zoom * 1.35);
    else if (event.key === '-') zoomAt(camera.zoom / 1.35);
    else return;
    event.preventDefault();
  });
  document.addEventListener('keydown', event => {
    if (page !== 'explore' || $('guide').open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (!live.enabled && event.code === 'Space' && !event.target.closest('button, a, [role="button"]')) {
      event.preventDefault();
      setPlayback(!clock.playing);
    }
    if (event.key.toLowerCase() === 'r') resetView();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) setPlayback(false);
  });

  $('planetA').addEventListener('change', () => renderComparison(...selectedPair()));
  $('planetB').addEventListener('change', () => renderComparison(...selectedPair()));
  $('swapPlanets').addEventListener('click', () => renderComparison(...selectedPair().reverse()));
  $('comparePlanet').addEventListener('click', () => {
    let [, other] = selectedPair();
    if (other === selected) other = byId.get(selected.id === 'earth' ? 'mars' : 'earth');
    renderComparison(selected, other);
    location.hash = 'compare';
  });
  $('openGuide').addEventListener('click', () => $('guide').showModal());
  window.addEventListener('hashchange', () => route(true));
})();
