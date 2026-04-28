# AMap MCP 工具 API 参考

本文档整理了 AMap MCP Server 暴露的工具方法，统一格式、参数说明、必填项与示例，便于快速查阅与调用。

- 坐标格式统一为：`经度,纬度`（例如 `121.506,31.245`）。
- 若未特别说明，单位为米，字符串参数不含空格时建议直接传入中文或英文文本。
- MCP 调用示例中的 `arguments` 为工具的入参对象。

## 索引
- maps_geo
- maps_ip_location
- maps_weather
- maps_search_detail
- maps_bicycling
- maps_direction_walking
- maps_direction_driving
- maps_direction_transit_integrated
- maps_distance
- maps_text_search
- maps_around_search

---

## maps_geo
- 描述：将结构化地址转换为经纬度坐标；支持地标、景区、建筑物名称解析。
- 必填：`address`
- 参数：
  - `address` string：待解析的结构化地址信息
  - `city` string：可选，指定查询的城市
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "address": { "type": "string", "description": "待解析的结构化地址信息" },
    "city": { "type": "string", "description": "指定查询的城市" }
  },
  "required": ["address"]
}
```
- 示例：
```json
{
  "name": "maps_geo",
  "arguments": { "address": "上海市浦东新区世纪大道100号", "city": "上海" }
}
```

## maps_ip_location
- 描述：根据用户输入的 IP 地址定位其所在位置。
- 必填：`ip`
- 参数：
  - `ip` string：IP 地址
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "ip": { "type": "string", "description": "IP地址" }
  },
  "required": ["ip"]
}
```
- 示例：
```json
{
  "name": "maps_ip_location",
  "arguments": { "ip": "8.8.8.8" }
}
```

## maps_weather
- 描述：根据城市名称或标准 adcode 查询指定城市的天气。
- 必填：`city`
- 参数：
  - `city` string：城市名称或 adcode
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "city": { "type": "string", "description": "城市名称或者adcode" }
  },
  "required": ["city"]
}
```
- 示例：
```json
{
  "name": "maps_weather",
  "arguments": { "city": "310000" }
}
```

## maps_search_detail
- 描述：查询关键词搜或周边搜获取到的 POI ID 的详细信息。
- 必填：`id`
- 参数：
  - `id` string：关键词搜或周边搜返回的 POI ID
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "id": { "type": "string", "description": "关键词搜或者周边搜获取到的POI ID" }
  },
  "required": ["id"]
}
```
- 示例：
```json
{
  "name": "maps_search_detail",
  "arguments": { "id": "B0FFG8F9V1" }
}
```

## maps_bicycling
- 描述：骑行路径规划，考虑天桥、单行线、封路等，最大支持 500km 路线。
- 必填：`origin`, `destination`
- 参数：
  - `origin` string：出发点经纬度（`经度,纬度`）
  - `destination` string：目的地经纬度（`经度,纬度`）
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "origin": { "type": "string", "description": "出发点经纬度，坐标格式为：经度，纬度" },
    "destination": { "type": "string", "description": "目的地经纬度，坐标格式为：经度，纬度" }
  },
  "required": ["origin", "destination"]
}
```
- 示例：
```json
{
  "name": "maps_bicycling",
  "arguments": { "origin": "121.506,31.245", "destination": "121.431,31.230" }
}
```

## maps_direction_walking
- 描述：步行路径规划（100km 以内）。
- 必填：`origin`, `destination`
- 参数：
  - `origin` string：出发点经纬度
  - `destination` string：目的地经纬度
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "origin": { "type": "string", "description": "出发点经度，纬度，坐标格式为：经度，纬度" },
    "destination": { "type": "string", "description": "目的地经度，纬度，坐标格式为：经度，纬度" }
  },
  "required": ["origin", "destination"]
}
```
- 示例：
```json
{
  "name": "maps_direction_walking",
  "arguments": { "origin": "121.506,31.245", "destination": "121.431,31.230" }
}
```

## maps_direction_driving
- 描述：驾车路径规划（小客车/轿车）。
- 必填：`origin`, `destination`
- 参数：
  - `origin` string：出发点经纬度
  - `destination` string：目的地经纬度
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "origin": { "type": "string", "description": "出发点经度，纬度，坐标格式为：经度，纬度" },
    "destination": { "type": "string", "description": "目的地经度，纬度，坐标格式为：经度，纬度" }
  },
  "required": ["origin", "destination"]
}
```
- 示例：
```json
{
  "name": "maps_direction_driving",
  "arguments": { "origin": "121.506,31.245", "destination": "121.431,31.230" }
}
```

## maps_direction_transit_integrated
- 描述：公共交通综合路径规划（火车/公交/地铁等）。跨城场景必须传起点与终点城市。
- 必填：`origin`, `destination`, `city`, `cityd`
- 参数：
  - `origin` string：出发点经纬度
  - `destination` string：目的地经纬度
  - `city` string：起点城市
  - `cityd` string：终点城市
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "origin": { "type": "string", "description": "出发点经度，纬度，坐标格式为：经度，纬度" },
    "destination": { "type": "string", "description": "目的地经度，纬度，坐标格式为：经度，纬度" },
    "city": { "type": "string", "description": "公共交通规划起点城市" },
    "cityd": { "type": "string", "description": "公共交通规划终点城市" }
  },
  "required": ["origin", "destination", "city", "cityd"]
}
```
- 示例：
```json
{
  "name": "maps_direction_transit_integrated",
  "arguments": {
    "origin": "121.506,31.245",
    "destination": "121.431,31.230",
    "city": "上海",
    "cityd": "杭州"
  }
}
```

## maps_distance
- 描述：测量两个经纬度坐标之间的距离；支持驾车、步行与球面距离。
- 必填：`origins`, `destination`
- 参数：
  - `origins` string：起点经纬度，可传多个坐标，使用竖线分隔（例如 `120,30|120,31`）
  - `destination` string：终点经纬度
  - `type` string：距离测量类型（`1` 驾车、`0` 直线、`3` 步行）
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "origins": { "type": "string", "description": "起点经度，纬度，可以传多个坐标，使用竖线隔离，比如120,30|120,31" },
    "destination": { "type": "string", "description": "终点经度，纬度" },
    "type": { "type": "string", "description": "距离测量类型,1代表驾车距离测量，0代表直线距离测量，3步行距离测量" }
  },
  "required": ["origins", "destination"]
}
```
- 示例：
```json
{
  "name": "maps_distance",
  "arguments": { "origins": "120,30|120,31", "destination": "121,31", "type": "1" }
}
```

## maps_text_search
- 描述：关键词搜，根据用户传入关键词，搜索相关 POI。
- 必填：`keywords`
- 参数：
  - `keywords` string：搜索关键词
  - `city` string：可选，查询城市
  - `types` string：可选，POI 类型（例如 `加油站`）
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "keywords": { "type": "string", "description": "搜索关键词" },
    "city": { "type": "string", "description": "查询城市" },
    "types": { "type": "string", "description": "POI类型，比如加油站" }
  },
  "required": ["keywords"]
}
```
- 示例：
```json
{
  "name": "maps_text_search",
  "arguments": { "keywords": "陆家嘴", "city": "上海" }
}
```

## maps_around_search
- 描述：周边搜，根据关键词与中心点坐标，在指定半径范围搜索 POI。
- 必填：`location`（注意：文档规定仅 `location` 必填；若需更精确，建议同时提供 `keywords` 与 `radius`）
- 参数：
  - `keywords` string：可选，搜索关键词
  - `location` string：中心点经纬度（`经度,纬度`）
  - `radius` string：可选，搜索半径（米）
- Input Schema：
```json
{
  "type": "object",
  "properties": {
    "keywords": { "type": "string", "description": "搜索关键词" },
    "location": { "type": "string", "description": "中心点经度纬度" },
    "radius": { "type": "string", "description": "搜索半径" }
  },
  "required": ["location"]
}
```
- 示例：
```json
{
  "name": "maps_around_search",
  "arguments": { "keywords": "咖啡", "location": "121.506,31.245", "radius": "1000" }
}
```