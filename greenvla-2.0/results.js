(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  let hatchSeq = 0;

  function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  function renderGreenWamBars(targetId, cfg) {
    const host = document.getElementById(targetId);
    if (!host) return;
    host.innerHTML = '';

    const { bars, yMin, yMax, title, subtitle = '', width = 360, height = 205, valSuffix = '' } = cfg;
    const padL = yMin > 0 ? 30 : 10;
    const padR = 10;
    const padT = 32;
    const padB = 44;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const slot = plotW / bars.length;
    const barW = Math.min(52, slot * 0.66);
    const yBase = padT + plotH;

    hatchSeq += 1;
    const patId = `res-gw-hatch-${hatchSeq}`;

    const svg = svgEl('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      'aria-label': title,
      style: 'width:100%;height:auto;display:block;'
    });

    const defs = svgEl('defs');
    const pat = svgEl('pattern', {
      id: patId,
      width: 7,
      height: 7,
      patternUnits: 'userSpaceOnUse',
      patternTransform: 'rotate(45)'
    });
    pat.appendChild(svgEl('rect', { width: 7, height: 7, fill: '#e6f3ee' }));
    pat.appendChild(svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 7, stroke: '#7bc0a8', 'stroke-width': 2.4 }));
    defs.appendChild(pat);
    svg.appendChild(defs);

    svg.appendChild(svgEl('line', {
      x1: padL - 4, y1: yBase, x2: width - padR + 4, y2: yBase,
      stroke: '#59635f', 'stroke-width': 1.3
    }));

    if (yMin > 0) {
      svg.appendChild(svgEl('text', {
        x: padL - 8, y: yBase + 4, 'text-anchor': 'end',
        'font-size': 10.5, fill: '#66706c', class: 'tabular'
      }, String(yMin)));
      svg.appendChild(svgEl('path', {
        d: `M${padL - 2} ${yBase - 4} L${padL + 3} ${yBase + 4} M${padL + 3} ${yBase - 4} L${padL + 8} ${yBase + 4}`,
        stroke: '#59635f', 'stroke-width': 1.1
      }));
    }

    const oursRef = bars.find(b => b[2] === 'ours');
    const oursVal = oursRef ? oursRef[1] : null;
    const barGroups = [];
    const subDefault = subtitle;

    bars.forEach((b, i) => {
      const [label, val, role, customVal] = b;
      const vtxt = customVal !== undefined ? customVal : `${val.toFixed(1)}${valSuffix}`;
      const cx = padL + slot * (i + 0.5);
      const frac = Math.max(0.03, (val - yMin) / (yMax - yMin));
      const bh = frac * plotH;
      const x = cx - barW / 2;
      const y = yBase - bh;

      let fill = '#dde3e5';
      let valCol = '#5a635f';
      let lblCol = '#5a635f';
      let fw = '500';
      let stroke = null;

      if (role === 'ours') {
        fill = '#167d63'; valCol = '#0f5c48'; lblCol = '#0f5c48'; fw = '700';
      } else if (role === 'lite') {
        fill = '#4aa88c'; valCol = '#167d63'; lblCol = '#167d63'; fw = '700';
      } else if (role === 'sibling') {
        fill = `url(#${patId})`; valCol = '#2a755d'; lblCol = '#2a755d'; fw = '600'; stroke = '#6ab39b';
      } else if (role === 'v1') {
        fill = '#b4c2c7'; valCol = '#4a5552'; lblCol = '#4a5552'; fw = '600';
      } else if (role === 'frontier') {
        fill = '#b8cad6'; valCol = '#3b5160'; lblCol = '#3b5160'; fw = '600';
      } else if (role === 'base') {
        fill = '#c7d1d5'; valCol = '#525d5a'; lblCol = '#525d5a'; fw = '500';
      }

      const g = svgEl('g', { class: 'res-bar-g' });
      const cleanName = label.replace(/\n/g, ' ')
        .replace('Green WAM', 'GreenWAM')
        .replace('Fast WAM', 'Fast-WAM')
        .replace('Giga Brain', 'GigaBrain')
        .replace('OLA Sem', 'OLA-Sem')
        .replace('Simate beta', 'Simate-beta');
      const hitX = padL + slot * i;
      g.appendChild(svgEl('rect', {
        x: hitX.toFixed(1), y: 0, width: slot.toFixed(1), height,
        fill: 'transparent'
      }));

      const r = Math.min(6, barW / 2, bh / 2);
      const d = `M${x.toFixed(1)},${yBase} L${x.toFixed(1)},${(y + r).toFixed(1)} Q${x.toFixed(1)},${y.toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)} L${(x + barW - r).toFixed(1)},${y.toFixed(1)} Q${(x + barW).toFixed(1)},${y.toFixed(1)} ${(x + barW).toFixed(1)},${(y + r).toFixed(1)} L${(x + barW).toFixed(1)},${yBase} Z`;
      const pathAttrs = {
        d, fill, class: 'res-bar-shape',
        style: `transform-origin:${cx.toFixed(1)}px ${yBase}px;transition-delay:${i * 35}ms;`
      };
      if (stroke) {
        pathAttrs.stroke = stroke;
        pathAttrs['stroke-width'] = 1.2;
      }
      g.appendChild(svgEl('path', pathAttrs));

      g.appendChild(svgEl('text', {
        x: cx.toFixed(1), y: (y - 7).toFixed(1),
        'text-anchor': 'middle', 'font-size': 11.4, 'font-weight': fw,
        fill: valCol, class: 'tabular'
      }, vtxt));

      const lines = label.split('\n');
      const lblFs = slot < 54 ? 9.6 : 10.4;
      lines.forEach((ln, li) => {
        g.appendChild(svgEl('text', {
          x: cx.toFixed(1), y: (yBase + 15 + li * 12.5).toFixed(1),
          'text-anchor': 'middle', 'font-size': lblFs,
          'font-weight': (role === 'ours' || role === 'lite' || role === 'sibling') ? fw : '400',
          fill: lblCol
        }, ln));
      });

      g.dataset.label = cleanName;
      g.dataset.val = vtxt;
      g.dataset.num = String(val);
      g.dataset.role = role;
      svg.appendChild(g);
      barGroups.push(g);
    });

    host.appendChild(svg);

    const tEl = document.createElement('div');
    tEl.className = 'res-panel-title';
    tEl.textContent = title;
    host.appendChild(tEl);

    if (subDefault) {
      const sEl = document.createElement('div');
      sEl.className = 'res-panel-sub';
      sEl.textContent = subDefault;
      host.appendChild(sEl);
    }

    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      host.classList.add('is-anim-ready');
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            host.classList.add('is-visible');
            io.disconnect();
          }
        });
      }, { threshold: 0.15 });
      io.observe(host);
    }
  }

  /* =========================================================
     04.1 · FIGURE 1 · EMBODIED SPATIAL VLM BENCHMARKS
     ========================================================= */
  const VLM_PAIRED = [
    ['Where2Place', 36.34, 75.26, '#2 of 8 · >Cosmos3-64B & Gemini 3.1 Pro'],
    ['BLINK Multi-view', 54.14, 89.47, '#1 · +33.1 vs DR-MV3D 3B'],
    ['PixMo Points F1', 23.10, 43.37, '1.88× pointing F1 vs base'],
    ['RefSpatial', 30.91, 48.38, '>Qwen3-VL-4B (46.6) & RoboBrain2-7B (42.2)'],
    ['SAT', 60.00, 76.67, 'Top-3 of 8 · >UnifoLM-ER-4B (76.0)'],
    ['RoboSpatial-Home', 63.71, 75.71, '#1 of 7 · >UnifoLM-ER-4B (73.1) & Cosmos3-64B'],
    ['BLINK (D+R)', 76.31, 85.67, 'Top-3 of 6 · on par with Molmo2-ER-4B'],
    ['VSR (zero-shot)', 81.34, 89.61, '#1 · >UnifoLM-ER-4B (88.1) & RoboBrain2-7B'],
    ['CV-Bench', 84.89, 87.55, 'Top-4 of 8 · >Thinker-4B (86.3)'],
    ['EmbSpatial', 75.36, 77.75, '>RoboBrain2-7B (76.3) & Lumo-7B (75.6)']
  ];

  function initVlmSection() {
    renderGreenWamBars('res-vlm-avg', {
      bars: [
        ['GreenVLA\n2.0', 71.7, 'ours'],
        ['RoboBrain\n2.0-7B', 61.4, 'peer'],
        ['Gemini\n3.1 Pro', 71.2, 'frontier'],
        ['Embodied\nR1.5-8B', 71.2, 'peer'],
        ['Cosmos3\n64B', 71.5, 'frontier'],
        ['UnifoLM\nER-4B', 76.4, 'peer']
      ],
      yMin: 50, yMax: 81,
      title: '4-Task Spatial Average', subtitle: 'RefSpatial · Where2Place · CV-Bench · RoboSpatial',
      width: 440, height: 210
    });

    renderGreenWamBars('res-vlm-robospatial', {
      bars: [
        ['GreenVLA\n2.0', 75.7, 'ours'],
        ['RoboBrain\n2.0-7B', 54.2, 'peer'],
        ['Gemini\n3.1 Pro', 65.1, 'frontier'],
        ['Embodied\nR1.5-8B', 69.7, 'peer'],
        ['Cosmos3\n64B', 70.0, 'frontier'],
        ['UnifoLM\nER-4B', 73.1, 'peer']
      ],
      yMin: 45, yMax: 81,
      title: 'RoboSpatial-Home', subtitle: '350 samples',
      width: 440, height: 210
    });

    renderGreenWamBars('res-vlm-where2place', {
      bars: [
        ['GreenVLA\n2.0', 75.3, 'ours'],
        ['Gemini\n3.1 Pro', 61.0, 'frontier'],
        ['RoboBrain\n2.0-7B', 63.6, 'peer'],
        ['Cosmos3\n64B', 71.0, 'frontier'],
        ['Embodied\nR1.5-8B', 74.0, 'peer'],
        ['UnifoLM\nER-4B', 82.0, 'peer']
      ],
      yMin: 50, yMax: 87,
      title: 'Where2Place', subtitle: '100 samples',
      width: 440, height: 210
    });

    renderGreenWamBars('res-vlm-blink', {
      bars: [
        ['GreenVLA\n2.0', 89.5, 'ours'],
        ['Gemini 2.0\nFlash', 41.4, 'frontier'],
        ['Qwen3.5\n4B base', 54.1, 'base'],
        ['GPT-4o', 54.1, 'frontier'],
        ['Claude 3.5\nSonnet', 54.9, 'frontier'],
        ['Phi-4\nMM', 76.7, 'peer']
      ],
      yMin: 30, yMax: 98,
      title: 'BLINK Multi-view', subtitle: '133 image pairs',
      width: 440, height: 210
    });

    // Full 10/10 paired gain chart
    const pairedHost = document.getElementById('res-vlm-paired');
    if (pairedHost) {
      const svg = svgEl('svg', {
        viewBox: '0 0 1040 245',
        role: 'img',
        'aria-label': 'Paired Qwen3.5-4B base vs GreenVLA 2.0 Stage-1 gains across 10 embodied spatial benchmarks',
        style: 'width:100%;height:auto;display:block;'
      });
      const y0 = 200;
      const plotH = 152;
      svg.appendChild(svgEl('line', { x1: 30, y1: y0, x2: 1020, y2: y0, stroke: '#59635f', 'stroke-width': 1.2 }));
      [25, 50, 75, 100].forEach(t => {
        const yy = y0 - (t / 100) * plotH;
        svg.appendChild(svgEl('line', { x1: 30, y1: yy, x2: 1020, y2: yy, stroke: '#ece9e0', 'stroke-width': 1 }));
        svg.appendChild(svgEl('text', { x: 24, y: yy + 3.5, 'text-anchor': 'end', 'font-size': 10, fill: '#66706c', class: 'tabular' }, String(t)));
      });

      const slot = 980 / VLM_PAIRED.length;
      VLM_PAIRED.forEach(([name, b, o], i) => {
        const cx = 36 + slot * (i + 0.5);
        const bw = 24;
        const bh1 = (b / 100) * plotH;
        const bh2 = (o / 100) * plotH;
        svg.appendChild(svgEl('rect', { x: (cx - bw - 2).toFixed(1), y: (y0 - bh1).toFixed(1), width: bw, height: bh1.toFixed(1), rx: 4, fill: '#c7d1d5' }));
        svg.appendChild(svgEl('rect', { x: (cx + 2).toFixed(1), y: (y0 - bh2).toFixed(1), width: bw, height: bh2.toFixed(1), rx: 4, fill: '#167d63' }));
        svg.appendChild(svgEl('text', { x: (cx - bw / 2 - 2).toFixed(1), y: (y0 - bh1 - 5).toFixed(1), 'text-anchor': 'middle', 'font-size': 9.8, fill: '#66706c', class: 'tabular' }, b.toFixed(1)));
        svg.appendChild(svgEl('text', { x: (cx + bw / 2 + 2).toFixed(1), y: (y0 - bh2 - 5).toFixed(1), 'text-anchor': 'middle', 'font-size': 10.4, 'font-weight': 700, fill: '#0f5c48', class: 'tabular' }, o.toFixed(1)));
        svg.appendChild(svgEl('text', { x: cx.toFixed(1), y: (y0 - Math.max(bh1, bh2) - 19).toFixed(1), 'text-anchor': 'middle', 'font-size': 9.8, 'font-weight': 700, fill: '#167d63', class: 'tabular' }, `+${(o - b).toFixed(1)}`));
        const shortName = name.replace(' Multi-view', '\nMulti-view').replace(' Points F1', '\nPoints F1').replace(' (zero-shot)', '\n(zero-shot)').replace('-Home', '\nHome');
        shortName.split('\n').forEach((ln, li) => {
          svg.appendChild(svgEl('text', { x: cx.toFixed(1), y: (y0 + 15 + li * 12).toFixed(1), 'text-anchor': 'middle', 'font-size': 10.3, fill: '#343b38' }, ln));
        });
      });
      pairedHost.appendChild(svg);
    }
  }

  /* =========================================================
     04.2 · FIGURE 2 · GENERALIST SIMULATION BENCHMARKS (4 SUITES)
     ========================================================= */
  function initSimSection() {
    renderGreenWamBars('res-sim-geniesim', {
      bars: [
        ['GreenVLA\n2.0', 70.5, 'ours'],
        ['GR00T\nN1.7', 46.8, 'peer'],
        ['π₀.₅', 57.4, 'peer'],
        ['Xiaomi\nR1', 59.4, 'peer'],
        ['Giga\nBrain', 65.0, 'peer'],
        ['DM0.5', 70.8, 'peer'],
        ['GO-3\nNano', 78.8, 'peer']
      ],
      yMin: 30, yMax: 86,
      title: 'GenieSim 3.6.0',
      subtitle: '4 suites · 3,067 episodes',
      width: 480, height: 215
    });

    renderGreenWamBars('res-sim-robodojo', {
      bars: [
        ['GreenVLA\n2.0 Lite', 30.2, 'lite'],
        ['X-VLA', 10.1, 'peer'],
        ['π₀.₅', 11.4, 'peer'],
        ['GreenVLA\n1.0', 14.2, 'v1'],
        ['Green\nWAM', 16.1, 'sibling'],
        ['Xiaomi\nR1', 20.1, 'peer'],
        ['Galaxea\nG0.5', 20.2, 'peer'],
        ['DM0.5', 24.9, 'peer'],
        ['Simate\nbeta', 34.0, 'peer']
      ],
      yMin: 0, yMax: 39,
      title: 'RoboDojo Sim',
      subtitle: '54 tasks',
      width: 480, height: 215
    });

    renderGreenWamBars('res-sim-robotwin', {
      bars: [
        ['GreenVLA\n2.0', 61.0, 'ours'],
        ['Fast\nWAM', 39.9, 'peer'],
        ['Xiaomi\nR0', 40.5, 'peer'],
        ['X-VLA', 44.5, 'peer'],
        ['π₀.₅', 58.4, 'peer'],
        ['Giga\nBrain', 67.3, 'peer'],
        ['Green\nWAM', 67.5, 'sibling'],
        ['OLA\nSem', 71.3, 'peer']
      ],
      yMin: 20, yMax: 80,
      title: 'RoboTwin 2.0',
      subtitle: '50 tasks · clean & randomized',
      width: 480, height: 215
    });

    renderGreenWamBars('res-sim-rc365', {
      bars: [
        ['GreenVLA\n2.0', 51.6, 'ours'],
        ['GreenVLA\n2.0 Lite', 38.5, 'lite'],
        ['GR00T\nN1.6', 21.9, 'peer'],
        ['GR00T\nN1.5', 23.9, 'peer']
      ],
      yMin: 0, yMax: 60,
      title: 'RoboCasa365',
      subtitle: '50 tasks · 2,500 episodes',
      width: 480, height: 215
    });
  }

  /* =========================================================
     04.3 · FIGURE 3 · REAL-WORLD AUTONOMOUS HUMANOID DEPLOYMENT
     ========================================================= */
  function initHumanoidSection() {
    renderGreenWamBars('res-humanoid-success', {
      bars: [
        ['GreenVLA\n2.0', 80, 'ours', '80%'],
        ['GreenVLA\n1.0', 65, 'v1', '65%']
      ],
      yMin: 0, yMax: 100,
      title: 'Grasp Success',
      subtitle: 'Real-world shelf grasping (higher is better)',
      width: 240, height: 185
    });

    renderGreenWamBars('res-humanoid-steps', {
      bars: [
        ['GreenVLA\n2.0', 70, 'ours', '70k'],
        ['GreenVLA\n1.0', 280, 'v1', '280k']
      ],
      yMin: 0, yMax: 335,
      title: 'Fine-Tuning Steps',
      subtitle: '4× fewer steps (lower is faster)',
      width: 240, height: 185
    });
  }

  /* =========================================================
     04.4 · FIGURE 4 · AUTONOMOUS DRIVING (ALPASIM & LINGOQA)
     ========================================================= */
  function initDrivingSection() {
    renderGreenWamBars('res-drv-scene2hz', {
      bars: [
        ['GreenVLA\n2.0', 80.9, 'ours', '80.9'],
        ['Qwen-Drive\n4B', 58.1, 'peer', '58.1']
      ],
      yMin: 0, yMax: 96,
      title: 'AlpaSim Scene',
      subtitle: 'Closed-loop driving score (0–100)',
      width: 225, height: 205
    });

    renderGreenWamBars('res-drv-km2hz', {
      bars: [
        ['GreenVLA\n2.0', 1.17, 'ours', '1.17'],
        ['Qwen-Drive\n4B', 0.48, 'peer', '0.48']
      ],
      yMin: 0, yMax: 1.42,
      title: 'AlpaSim km / Inc.',
      subtitle: 'Kilometers driven per incident',
      width: 225, height: 205
    });

    renderGreenWamBars('res-drv-lingoqa', {
      bars: [
        ['GreenVLA\n2.0', 74.6, 'ours'],
        ['GreenVLA\n2.0 Lite', 65.8, 'lite'],
        ['GPT\n4o', 56.0, 'peer'],
        ['Wayve\n7B', 60.8, 'peer'],
        ['Alpa-R1\n7B', 66.2, 'peer'],
        ['DriveMM\n7B', 69.2, 'peer'],
        ['Qwen3-VL\n32B', 72.2, 'peer'],
        ['Alpa 1.5\n10B', 74.2, 'peer'],
        ['Alpa 2\nEdge', 75.2, 'peer'],
        ['Alpa 2\n34B', 79.2, 'peer']
      ],
      yMin: 45, yMax: 86,
      title: 'LingoQA',
      subtitle: 'Driving scene question answering (%)',
      width: 640, height: 205
    });

    const drvTabs = [...document.querySelectorAll('.res-drv-tab[data-drv-idx]')];
    const drvCards = [...document.querySelectorAll('#res-drv-videos .res-video-card')];
    if (drvTabs.length && drvCards.length) {
      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const selectDrv = (idx, userTriggered) => {
        drvTabs.forEach(t => t.setAttribute('aria-selected', String(Number(t.dataset.drvIdx) === idx)));
        drvCards.forEach((card, i) => {
          const on = i === idx;
          card.classList.toggle('is-mob-active', on);
          const vid = card.querySelector('video');
          if (!vid) return;
          if (on) {
            if (userTriggered && !reducedMotion) {
              delete vid.dataset.userPaused;
              vid.muted = true;
              vid.play().catch(() => {});
            }
          } else if (!vid.paused) {
            vid.dataset.autoPaused = 'true';
            vid.pause();
          }
        });
      };
      drvTabs.forEach(tab => {
        tab.addEventListener('click', () => selectDrv(Number(tab.dataset.drvIdx), true));
      });
    }
  }

  /* =========================================================
     04.5 · FIGURE 5 · INTERACTIVE SUBTASK ANNOTATION PLAYER
     ========================================================= */
  const SUBTASK_CASES = {
    humanoid: {
      src: 'media/subtask_notebook_bottle.mp4',
      poster: 'media/posters/subtask_notebook_bottle.jpg',
      multiCam: true,
      duration: 37.5,
      segments: [
        { start: 0.0, end: 3.0, text: 'Turn from the counter and walk toward the display shelf.' },
        { start: 3.0, end: 10.0, text: 'Reach out and pick up the notebook from the shelf with the right hand.' },
        { start: 10.0, end: 17.0, text: 'Reach down and grasp the black bottle with the left hand.' },
        { start: 17.0, end: 22.0, text: 'Turn around and walk back to the counter holding both items.' },
        { start: 22.0, end: 31.0, text: 'Place the bottle and the notebook into the shopping bag.' },
        { start: 31.0, end: 34.0, text: 'Grasp the handles and lift the packed bag from the counter.' },
        { start: 34.0, end: 37.5, text: 'Hand the completed order bag to the customer.' }
      ]
    },
    ego: {
      src: 'media/subtask_vqa_ego.mp4',
      poster: 'media/posters/subtask_vqa_ego.jpg',
      multiCam: false,
      duration: 34.6,
      segments: [
        { start: 0.0, end: 5.0, text: 'Put the small package into the transparent storage box.' },
        { start: 5.0, end: 6.0, text: 'Put the remaining small package into the transparent storage box.' },
        { start: 6.0, end: 12.0, text: 'Put the small package into the compartment of the transparent storage box.' },
        { start: 12.0, end: 13.0, text: 'Place the transparent small box with white items into the middle compartment of the transparent storage box.' },
        { start: 13.0, end: 15.0, text: 'Place the transparent small box with red items into the right compartment of the transparent storage box.' },
        { start: 15.0, end: 17.0, text: 'Cover the transparent storage box with the lid to complete the organization.' },
        { start: 17.0, end: 19.0, text: 'Close the lid of the transparent storage box.' },
        { start: 19.0, end: 21.0, text: 'Pick up the cloth.' },
        { start: 21.0, end: 23.0, text: 'Wipe the surface of the desktop with a cloth.' },
        { start: 23.0, end: 24.0, text: 'Wipe the surface of the transparent storage box with a cloth.' },
        { start: 24.0, end: 25.0, text: 'Wipe the left area of the table with the rag.' },
        { start: 25.0, end: 27.0, text: 'Wipe the right area of the table with the rag.' },
        { start: 27.0, end: 29.0, text: 'Wipe the middle area of the table with the rag.' },
        { start: 29.0, end: 30.0, text: 'Wipe the left area of the table with the rag.' },
        { start: 30.0, end: 31.0, text: 'Wipe the middle area of the table with the cloth.' },
        { start: 31.0, end: 33.0, text: 'Wipe the left area of the table with the cloth.' },
        { start: 33.0, end: 34.6, text: 'Fold the cloth and place it on the right side of the table.' }
      ]
    },
    robodojo: {
      src: 'media/subtask_vqa_robodojo.mp4',
      poster: 'media/posters/subtask_vqa_robodojo.jpg',
      multiCam: false,
      duration: 7.68,
      segments: [
        { start: 0.0, end: 1.0, text: 'Right gripper picks up the coin from the table.' },
        { start: 1.0, end: 3.0, text: 'Right gripper moves the coin toward the left gripper.' },
        { start: 3.0, end: 5.0, text: 'Left gripper takes the coin from the right gripper.' },
        { start: 5.0, end: 7.0, text: 'Left gripper places the coin into the pink piggy bank.' },
        { start: 7.0, end: 7.68, text: 'Left gripper retracts away from the piggy bank.' }
      ]
    }
  };

  function initVideoQaPlayer() {
    const video = document.getElementById('res-vqa-video');
    const wrap = document.getElementById('res-vqa-video-wrap');
    const backdrop = document.getElementById('res-vqa-backdrop');
    const camsEl = document.getElementById('res-vqa-cams');
    const track = document.getElementById('res-vqa-track');
    const textEl = document.getElementById('res-vqa-phase-text');
    const tabBtns = Array.from(document.querySelectorAll('.res-vqa-tab[data-vqa-case]'));
    if (!video || !track) return;

    let currentKey = 'humanoid';
    let c = SUBTASK_CASES[currentKey];
    let segBtns = [];
    let segFills = [];
    let playheadEl = null;
    let activeIdx = -1;
    let rafId = null;
    let scrubbing = false;
    let wasPlayingBeforeScrub = false;

    function getDuration() {
      return Number.isFinite(video.duration) && video.duration > 0 ? video.duration : c.duration;
    }

    function renderAtTime(t) {
      if (!segBtns.length) return;
      const dur = getDuration();
      const clampedT = Math.max(0, Math.min(dur, t || 0));

      let idx = c.segments.findIndex(s => clampedT >= s.start && clampedT < s.end);
      if (idx === -1) idx = clampedT >= c.segments[c.segments.length - 1].start ? c.segments.length - 1 : 0;

      const seg = c.segments[idx];
      const segSpan = Math.max(0.05, seg.end - seg.start);
      const segFrac = Math.max(0, Math.min(1, (clampedT - seg.start) / segSpan));

      segBtns.forEach((b, i) => {
        b.classList.toggle('is-active', i === idx);
        b.classList.toggle('is-past', i < idx);
        const fill = segFills[i];
        if (fill) {
          fill.style.width = i < idx ? '100%' : i === idx ? `${(segFrac * 100).toFixed(2)}%` : '0%';
        }
      });

      if (playheadEl) {
        const activeBtn = segBtns[idx];
        if (activeBtn && activeBtn.offsetWidth > 0) {
          const px = activeBtn.offsetLeft + segFrac * activeBtn.offsetWidth;
          playheadEl.style.left = `${px.toFixed(1)}px`;
        } else {
          playheadEl.style.left = `${((clampedT / Math.max(0.1, dur)) * 100).toFixed(2)}%`;
        }
      }

      if (idx !== activeIdx) {
        activeIdx = idx;
        if (textEl) textEl.textContent = seg.text;
      }
    }

    function timeFromClientX(clientX) {
      const rect = track.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      for (let i = 0; i < segBtns.length; i++) {
        const b = segBtns[i];
        const left = b.offsetLeft;
        const right = left + b.offsetWidth;
        if (x <= right || i === segBtns.length - 1) {
          const frac = b.offsetWidth > 0 ? Math.max(0, Math.min(1, (x - left) / b.offsetWidth)) : 0;
          const seg = c.segments[i];
          return seg.start + frac * (seg.end - seg.start);
        }
      }
      return 0;
    }

    function seekToTime(t, autoPlay = false) {
      const dur = getDuration();
      const clampedT = Math.max(0, Math.min(dur, t));
      renderAtTime(clampedT);
      try {
        video.currentTime = clampedT;
        if (autoPlay) video.play().catch(() => {});
      } catch (_) {}
    }

    function stopRaf() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }

    function startRaf() {
      stopRaf();
      const tick = () => {
        if (video.paused || video.ended) {
          stopRaf();
          renderAtTime(video.currentTime);
          return;
        }
        if (!scrubbing) renderAtTime(video.currentTime);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function buildTrack() {
      segBtns = [];
      segFills = [];
      activeIdx = -1;
      track.innerHTML = '';
      c.segments.forEach(seg => {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'res-vqa-seg';
        sb.style.flex = String(Math.max(0.5, seg.end - seg.start));
        sb.title = seg.text;
        sb.setAttribute('aria-label', seg.text);
        const fill = document.createElement('span');
        fill.className = 'res-vqa-seg-fill';
        sb.appendChild(fill);
        sb.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            seekToTime(seg.start, true);
          }
        });
        track.appendChild(sb);
        segBtns.push(sb);
        segFills.push(fill);
      });

      playheadEl = document.createElement('span');
      playheadEl.className = 'res-vqa-playhead';
      playheadEl.setAttribute('aria-hidden', 'true');
      track.appendChild(playheadEl);
      renderAtTime(0);
    }

    function selectCase(key, shouldLoad = true) {
      const next = SUBTASK_CASES[key];
      if (!next) return;
      const wasPlaying = shouldLoad && !video.paused && !video.ended;
      currentKey = key;
      c = next;

      tabBtns.forEach(btn => {
        btn.setAttribute('aria-selected', String(btn.dataset.vqaCase === key));
      });
      if (camsEl) camsEl.hidden = !c.multiCam;
      if (wrap) wrap.classList.toggle('is-single-cam', !c.multiCam);
      if (backdrop) {
        backdrop.hidden = c.multiCam;
        if (!c.multiCam) backdrop.src = c.poster;
      }

      stopRaf();
      if (shouldLoad) {
        video.pause();
        video.setAttribute('poster', c.poster);
        video.setAttribute('src', c.src);
        video.load();
        if (wasPlaying) video.play().catch(() => {});
      }
      buildTrack();
    }

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.vqaCase !== currentKey) {
          selectCase(btn.dataset.vqaCase, true);
        }
      });
    });

    let downX = 0;
    let dragged = false;
    track.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      scrubbing = true;
      dragged = false;
      downX = e.clientX;
      wasPlayingBeforeScrub = !video.paused;
      track.classList.add('is-scrubbing');
      track.setPointerCapture(e.pointerId);
      seekToTime(timeFromClientX(e.clientX), false);
    });
    track.addEventListener('pointermove', e => {
      if (!scrubbing) return;
      if (Math.abs(e.clientX - downX) > 4) dragged = true;
      seekToTime(timeFromClientX(e.clientX), false);
    });
    const endScrub = e => {
      if (!scrubbing) return;
      scrubbing = false;
      track.classList.remove('is-scrubbing');
      if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
      if (wasPlayingBeforeScrub || !dragged) video.play().catch(() => {});
    };
    track.addEventListener('pointerup', endScrub);
    track.addEventListener('pointercancel', endScrub);

    video.addEventListener('play', startRaf);
    video.addEventListener('pause', () => { stopRaf(); renderAtTime(video.currentTime); });
    video.addEventListener('ended', () => { stopRaf(); renderAtTime(video.currentTime); });
    video.addEventListener('timeupdate', () => { if (!scrubbing) renderAtTime(video.currentTime); });
    video.addEventListener('loadedmetadata', () => renderAtTime(video.currentTime));
    window.addEventListener('resize', () => renderAtTime(video.currentTime));

    selectCase('humanoid', false);
  }

  function boot() {
    initVlmSection();
    initSimSection();
    initHumanoidSection();
    initDrivingSection();
    initVideoQaPlayer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
