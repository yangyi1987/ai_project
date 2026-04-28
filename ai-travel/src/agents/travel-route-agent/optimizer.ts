import { env } from "@/config/env.js";

// --- 类型定义 ---

export interface Coordinate {
  name: string;
  lat: number;
  lng: number;
}

export interface RouteSegment {
  from: string;
  to: string;
  distanceKm: number;
}

export interface OptimizedRoute {
  orderedLocations: Coordinate[];
  totalDistanceKm: number;
  segments: RouteSegment[];
  routeType: "circular" | "one-way";
}

// --- Haversine 距离计算 ---

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistance(a: Coordinate, b: Coordinate): number {
  const R = 6371; // 地球半径 km
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// --- 距离矩阵 ---

export function buildDistanceMatrix(locations: Coordinate[]): number[][] {
  const n = locations.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = haversineDistance(locations[i], locations[j]);
      matrix[i][j] = d;
      matrix[j][i] = d;
    }
  }
  return matrix;
}

// --- 最近邻贪心启发式 ---

export function nearestNeighborTSP(
  distMatrix: number[][],
  startIdx: number,
  isCircular: boolean,
): { order: number[]; distance: number } {
  const n = distMatrix.length;
  const visited = new Set<number>([startIdx]);
  const order = [startIdx];
  let current = startIdx;
  let totalDist = 0;

  while (visited.size < n) {
    let nearest = -1;
    let nearestDist = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visited.has(i) && distMatrix[current][i] < nearestDist) {
        nearestDist = distMatrix[current][i];
        nearest = i;
      }
    }
    if (nearest === -1) break;
    totalDist += nearestDist;
    visited.add(nearest);
    order.push(nearest);
    current = nearest;
  }

  // 环线：加回起点的距离
  if (isCircular && order.length > 1) {
    totalDist += distMatrix[current][startIdx];
  }

  return { order, distance: totalDist };
}

// --- 2-opt 局部搜索优化 ---

export function twoOptImprove(
  order: number[],
  distMatrix: number[][],
  isCircular: boolean,
  fixedStart = false,
): { order: number[]; distance: number } {
  const n = order.length;
  if (n <= 3) {
    return {
      order,
      distance: computeTotalDistance(order, distMatrix, isCircular),
    };
  }

  let best = [...order];
  let bestDist = computeTotalDistance(best, distMatrix, isCircular);
  let improved = true;
  let iterations = 0;
  const maxIterations = 200;
  // fixedStart 时保持起点（位置 0）不动，只优化后续节点
  const startI = fixedStart ? 1 : 0;

  while (improved && iterations < maxIterations) {
    improved = false;
    iterations++;

    for (let i = startI; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const candidate = [...best];
        // 反转 [i, j] 区间
        let left = i;
        let right = j;
        while (left < right) {
          [candidate[left], candidate[right]] = [
            candidate[right],
            candidate[left],
          ];
          left++;
          right--;
        }

        const candidateDist = computeTotalDistance(
          candidate,
          distMatrix,
          isCircular,
        );
        if (candidateDist < bestDist) {
          best = candidate;
          bestDist = candidateDist;
          improved = true;
        }
      }
    }
  }

  return { order: best, distance: bestDist };
}

// --- 计算总距离 ---

export function computeTotalDistance(
  order: number[],
  distMatrix: number[][],
  isCircular: boolean,
): number {
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += distMatrix[order[i]][order[i + 1]];
  }
  if (isCircular && order.length > 1) {
    total += distMatrix[order[order.length - 1]][order[0]];
  }
  return total;
}

// --- Amap 地理编码 ---

interface AmapGeocodeResult {
  geocodes: Array<{
    formatted_address: string;
    location: string; // "lng,lat"
  }>;
}

async function geocodeSingle(name: string, retries = 2): Promise<Coordinate> {
  const url = `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(name)}&key=${env.AMAP_KEY}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch(url, { signal: controller.signal });
      const data = (await res.json()) as AmapGeocodeResult;

      if (!data.geocodes || data.geocodes.length === 0) {
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
          continue;
        }
        throw new Error(`无法解析地址: ${name}`);
      }

      const [lngStr, latStr] = data.geocodes[0].location.split(",");
      return {
        name,
        lat: parseFloat(latStr),
        lng: parseFloat(lngStr),
      };
    } catch (err) {
      if (
        attempt < retries &&
        !(err instanceof Error && err.message.startsWith("无法解析"))
      ) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`无法解析地址: ${name}`);
}

export async function geocodeLocations(names: string[]): Promise<Coordinate[]> {
  // 串行调用避免 API 限流
  const results: Coordinate[] = [];
  for (const name of names) {
    results.push(await geocodeSingle(name));
  }
  return results;
}

// --- 主入口：路线优化 ---

export async function optimizeRoute(
  locations: string[],
  routeType: "circular" | "one-way",
  startLocation?: string,
): Promise<OptimizedRoute> {
  // 1. 地理编码
  const allNames = startLocation ? [startLocation, ...locations] : locations;
  // 去重
  const uniqueNames = [...new Set(allNames)];
  const coords = await geocodeLocations(uniqueNames);

  // 2. 构建距离矩阵
  const distMatrix = buildDistanceMatrix(coords);
  const n = coords.length;
  const isCircular = routeType === "circular";

  // 3. 寻找最优路线
  let bestOrder: number[] = [];
  let bestDist = Infinity;

  if (isCircular) {
    // 环线：从每个起点尝试最近邻，取最优
    for (let start = 0; start < n; start++) {
      const { order, distance } = nearestNeighborTSP(distMatrix, start, true);
      if (distance < bestDist) {
        bestDist = distance;
        bestOrder = order;
      }
    }
  } else {
    // 单向：固定起点（如指定则为 index 0），最近邻
    const startIdx = startLocation ? 0 : 0;
    const { order, distance } = nearestNeighborTSP(distMatrix, startIdx, false);
    bestOrder = order;
    bestDist = distance;

    // 也尝试其他起点
    if (!startLocation) {
      for (let start = 1; start < n; start++) {
        const result = nearestNeighborTSP(distMatrix, start, false);
        if (result.distance < bestDist) {
          bestDist = result.distance;
          bestOrder = result.order;
        }
      }
    }
  }

  // 4. 2-opt 改进（有固定起点时保持起点不动）
  const improved = twoOptImprove(bestOrder, distMatrix, isCircular, !!startLocation);
  bestOrder = improved.order;
  bestDist = improved.distance;

  // 5. 构建各段信息
  const orderedCoords = bestOrder.map((i) => coords[i]);
  const segments: RouteSegment[] = [];
  for (let i = 0; i < bestOrder.length - 1; i++) {
    segments.push({
      from: coords[bestOrder[i]].name,
      to: coords[bestOrder[i + 1]].name,
      distanceKm:
        Math.round(distMatrix[bestOrder[i]][bestOrder[i + 1]] * 10) / 10,
    });
  }

  // 环线加回起点段
  if (isCircular && bestOrder.length > 1) {
    segments.push({
      from: coords[bestOrder[bestOrder.length - 1]].name,
      to: coords[bestOrder[0]].name,
      distanceKm:
        Math.round(
          distMatrix[bestOrder[bestOrder.length - 1]][bestOrder[0]] * 10,
        ) / 10,
    });
  }

  return {
    orderedLocations: orderedCoords,
    totalDistanceKm: Math.round(bestDist * 10) / 10,
    segments,
    routeType,
  };
}
