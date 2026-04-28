import { optimizeRoute, haversineDistance, buildDistanceMatrix, nearestNeighborTSP, twoOptImprove } from "./optimizer.js";

const C = {
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  reset: "\x1b[0m",
};

function ok(label: string) {
  console.log(`${C.green}✓${C.reset} ${label}`);
}

function fail(label: string, err: unknown) {
  console.log(`${C.red}✗${C.reset} ${label}: ${(err as Error).message}`);
}

console.log(`\n${C.bold}${C.cyan}=== 1. Haversine 距离计算测试 ===${C.reset}`);
try {
  const beijing = { name: "北京", lat: 39.9042, lng: 116.4074 };
  const shanghai = { name: "上海", lat: 31.2304, lng: 121.4737 };
  const dist = haversineDistance(beijing, shanghai);
  console.log(`  北京→上海: ${dist.toFixed(1)} km (预期 ~1068 km)`);
  if (Math.abs(dist - 1068) < 50) ok("Haversine 距离计算");
  else fail("Haversine 距离偏差过大", new Error(`${dist.toFixed(1)} km`));
} catch (e) {
  fail("Haversine", e);
}

console.log(`\n${C.bold}${C.cyan}=== 2. 距离矩阵 + 最近邻 TSP ===${C.reset}`);
try {
  const cities = [
    { name: "北京", lat: 39.9042, lng: 116.4074 },
    { name: "天津", lat: 39.0842, lng: 117.2010 },
    { name: "济南", lat: 36.6512, lng: 116.9972 },
    { name: "青岛", lat: 36.0671, lng: 120.3826 },
    { name: "南京", lat: 32.0603, lng: 118.7969 },
  ];

  const matrix = buildDistanceMatrix(cities);
  console.log(`  ${cities.length} 个城市距离矩阵:`);
  const header = "        " + cities.map(c => c.name.padEnd(6)).join("");
  console.log(`  ${C.dim}${header}${C.reset}`);
  for (let i = 0; i < cities.length; i++) {
    const row = cities[i].name.padEnd(6) + cities.map((_, j) =>
      (matrix[i][j]).toFixed(0).padStart(6)
    ).join("");
    console.log(`  ${C.dim}${row}${C.reset}`);
  }

  // 环线测试
  const circularResult = nearestNeighborTSP(matrix, 0, true);
  console.log(`\n  环线路线: ${circularResult.order.map(i => cities[i].name).join(" → ")} → ${cities[circularResult.order[0]].name}`);
  console.log(`  总距离: ${circularResult.distance.toFixed(1)} km`);

  // 2-opt 改进
  const improved = twoOptImprove(circularResult.order, matrix, true);
  console.log(`\n  2-opt 改进后: ${improved.order.map(i => cities[i].name).join(" → ")} → ${cities[improved.order[0]].name}`);
  console.log(`  总距离: ${improved.distance.toFixed(1)} km (减少 ${(circularResult.distance - improved.distance).toFixed(1)} km)`);
  ok("TSP 路线优化");
} catch (e) {
  fail("TSP", e);
}

console.log(`\n${C.bold}${C.cyan}=== 3. Amap 地理编码 + 完整优化 ===${C.reset}`);
try {
  console.log("  正在调用高德地图 API...");
  const startTime = Date.now();

  // 测试单向线路
  const oneWay = await optimizeRoute(
    ["天津", "济南", "青岛", "南京"],
    "one-way",
    "北京",
  );
  const elapsed = Date.now() - startTime;
  console.log(`\n  ${C.bold}单向线路（${elapsed}ms）:${C.reset}`);
  console.log(`  路线: ${oneWay.orderedLocations.map(l => l.name).join(" → ")}`);
  console.log(`  总距离: ${oneWay.totalDistanceKm} km`);
  for (const seg of oneWay.segments) {
    console.log(`    ${seg.from} → ${seg.to}: ${seg.distanceKm} km`);
  }
  ok("单向线路优化");

  // 测试环线
  const circular = await optimizeRoute(
    ["天津", "济南", "青岛"],
    "circular",
    "北京",
  );
  console.log(`\n  ${C.bold}环线路线:${C.reset}`);
  console.log(`  路线: ${circular.orderedLocations.map(l => l.name).join(" → ")} → ${circular.orderedLocations[0].name}`);
  console.log(`  总距离: ${circular.totalDistanceKm} km`);
  for (const seg of circular.segments) {
    console.log(`    ${seg.from} → ${seg.to}: ${seg.distanceKm} km`);
  }
  ok("环线路线优化");
} catch (e) {
  fail("完整优化", e);
}

console.log(`\n${C.bold}${C.green}=== 测试完成 ===${C.reset}\n`);
