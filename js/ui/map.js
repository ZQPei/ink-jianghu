// 墨韵江湖 — 极简水墨交互式 SVG 舆图

import { REGIONS, LOCATIONS } from "../data/world.js";

function getQuestHighlightNodes(state) {
  const nodes = new Set();
  if (state.mainStep === 0) nodes.add("pharmacy");
  else if (state.mainStep === 1) nodes.add("bamboo_grove");
  else if (state.mainStep === 2) {
    if (!state.flags.reported_letter) nodes.add("hall");
    else nodes.add("south_gate");
  } else if (state.mainStep === 3) nodes.add("sword_peak");
  else if (state.mainStep === 4 || state.mainStep === 5) nodes.add("heifeng");

  if (state.activeBounty) {
    if (state.activeBounty.type === "visit" && state.activeBounty.targetLocation) {
      nodes.add(state.activeBounty.targetLocation);
    } else if (state.activeBounty.type === "kill") {
      if ((state.activeBounty.progress || 0) >= state.activeBounty.needCount) {
        nodes.add("hall");
      } else if (state.activeBounty.targetNpc === "bandit_scout") {
        nodes.add("bamboo_grove");
      } else if (state.activeBounty.targetNpc === "highway_robber") {
        nodes.add("south_road");
      } else if (state.activeBounty.targetNpc === "xuedao_raider") {
        nodes.add("xuedao");
      }
    }
  }
  return nodes;
}

export function renderMapHTML(state) {
  const curLoc = LOCATIONS[state.location] || LOCATIONS.square;
  const region = REGIONS[curLoc.region];
  const nodes = Object.values(LOCATIONS).filter((l) => l.region === region.id);
  const adjacentSet = new Set(Object.values(curLoc.exits || {}));
  const questNodes = getQuestHighlightNodes(state);

  // 去重绘制所有连接路径
  const edgeKeys = new Set();
  const edges = [];
  for (const node of nodes) {
    for (const targetId of Object.values(node.exits || {})) {
      const target = LOCATIONS[targetId];
      if (!target || target.region !== region.id) continue;
      const key = [node.id, target.id].sort().join("--");
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      const isHot =
        (node.id === curLoc.id && adjacentSet.has(target.id)) ||
        (target.id === curLoc.id && adjacentSet.has(node.id));
      edges.push({ a: node, b: target, isHot });
    }
  }

  const edgesSvg = edges
    .map(
      (e) =>
        `<line class="map-edge ${e.isHot ? "is-hot" : ""}" x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}" />`
    )
    .join("");

  const nodesSvg = nodes
    .map((n) => {
      const isCurrent = n.id === curLoc.id;
      const isAdjacent = adjacentSet.has(n.id);
      const isVisited = Boolean(state.visited[n.id]);
      const clickable = !isCurrent && (isAdjacent || isVisited);
      const hasQuest = questNodes.has(n.id);
      const cls = [
        "map-node",
        isCurrent ? "is-current" : "",
        isAdjacent ? "is-adjacent" : "",
        isVisited ? "is-visited" : "is-unvisited",
        clickable ? "is-clickable" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const w = 86;
      const h = 38;
      const rx = n.x - w / 2;
      const ry = n.y - h / 2;

      return `
        <g class="${cls}" ${clickable ? `data-action="move" data-target="${n.id}" role="button" tabindex="0" aria-label="前往${n.name}"` : ""}>
          ${isCurrent ? `<rect class="map-node-pulse" x="${rx - 4}" y="${ry - 4}" width="${w + 8}" height="${h + 8}" rx="12" />` : ""}
          <rect class="map-node-box" x="${rx}" y="${ry}" width="${w}" height="${h}" rx="9" />
          <text class="map-node-title" x="${n.x}" y="${n.y + 1}" text-anchor="middle" dominant-baseline="middle">${n.shortName}</text>
          ${
            hasQuest
              ? `<circle class="map-quest-dot" cx="${rx + w - 5}" cy="${ry + 5}" r="5" />`
              : ""
          }
        </g>
      `;
    })
    .join("");

  const dirLabels = [
    { dir: "north", label: "北", icon: "↑" },
    { dir: "west", label: "西", icon: "←" },
    { dir: "east", label: "东", icon: "→" },
    { dir: "south", label: "南", icon: "↓" },
  ];

  const dirButtons = dirLabels
    .map(({ dir, label, icon }) => {
      const targetId = curLoc.exits?.[dir];
      const target = targetId ? LOCATIONS[targetId] : null;
      return `
        <button
          type="button"
          class="dir-btn dir-${dir}"
          ${target ? `data-action="move" data-target="${target.id}"` : "disabled"}
          title="${target ? `${label}往：${target.name}` : "此向无路"}"
        >
          <span class="dir-icon">${icon}</span>
          <span class="dir-name">${target ? target.shortName : label}</span>
        </button>
      `;
    })
    .join("");

  const portalBtn = curLoc.portal
    ? `<button type="button" class="btn btn-accent btn-sm map-portal-btn" data-action="move" data-target="${curLoc.portal.targetNode}">${curLoc.portal.label}</button>`
    : "";

  return `
    <div class="map-card card">
      <div class="card-head map-head">
        <div>
          <span class="badge badge-region">${region.name}</span>
          <span class="muted small-text">${region.subtitle}</span>
        </div>
        <div class="map-head-right">
          ${portalBtn}
          <span class="map-legend" title="红点表示主线或悬赏目标">
            <span class="legend-dot"></span>目标
          </span>
        </div>
      </div>
      <div class="map-svg-wrap">
        <svg class="map-svg" viewBox="${region.viewBox}" aria-label="${region.name}舆图">
          <defs>
            <pattern id="ink-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="14" r="0.9" class="map-grid-dot" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="600" height="420" fill="url(#ink-grid)" />
          ${edgesSvg}
          ${nodesSvg}
        </svg>
      </div>
      <div class="map-foot">
        <div class="dir-pad">${dirButtons}</div>
        <div class="map-tip muted">点击相邻或已探访地点直接前往 · 支持 WASD / 方向键</div>
      </div>
    </div>
  `;
}
