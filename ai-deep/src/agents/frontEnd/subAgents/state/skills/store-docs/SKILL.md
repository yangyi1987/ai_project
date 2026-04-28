---
name: store-docs
description: 创建 Zustand Store 的完整技能包。生成标准化 Store 代码（业务逻辑 + 类型定义）和领域文档。当需要创建新 Store 或重构现有 Store 时使用。
metadata:
  author: state-agent
  version: "2.0.0"
argument-hint: <store-name>
---

# Store 创建技能

本技能用于创建标准化的 Zustand Store，包括业务逻辑代码、类型定义和领域文档。

## 说明

本技能定义了 Zustand Store 的创建规范和输出结构。每个 Store 按业务领域独立组织，遵循"一个 Store 对应一个业务领域"的原则。创建 Store 时会同时生成代码文件和领域文档，确保代码与文档始终保持同步。

核心目标：
- **统一 Store 结构**：所有 Store 遵循相同的目录和文件组织方式
- **类型安全**：类型定义与业务逻辑分离，便于维护和复用
- **文档同步**：代码与领域文档一起生成，避免文档滞后

## 何时使用

- 创建新的 Zustand Store
- 重构现有 Store 以符合标准化结构
- 为现有 Store 补充缺失的类型定义或文档
- 需要了解某个 Store 的设计规范时

## 工作流程

### 1. 分析需求

- 确认 Store 的业务领域和职责边界
- 梳理状态结构：哪些是客户端状态，哪些是服务端状态
- 确定操作方法（actions）和异步数据流

### 2. 创建 Store 文件结构

使用 `save_file` 工具在 `store/` 目录下创建以下文件：

```
store/
  [storeName]/                    # Store 名称，根据业务领域命名（如 user、cart、product）
    [storeName].store.ts          # 业务逻辑：状态定义、actions、selectors
    [storeName].types.ts          # 类型定义：State、Actions、其他相关类型
```

**命名规则**：
- `[storeName]` 使用 camelCase，体现业务语义（如 `shoppingCart`、`userProfile`）
- 文件夹名称与文件名中的 `[storeName]` 保持一致
- 每个 Store 目录只包含该领域的状态逻辑

### 3. 编写类型定义（[storeName].types.ts）

将 `[storeName].store.ts` 中用到的所有类型集中在此文件中定义：

- **State 类型**：Store 的状态结构
- **Actions 类型**：所有操作方法的签名
- **其他类型**：业务相关的接口、枚举、工具类型

### 4. 编写业务逻辑（[storeName].store.ts）

按照 `references/` 目录中的规范编写 Store 逻辑。详见下方"参考资料"部分。

### 5. 生成领域文档

在 `state/skills/[storeName]/` 目录下生成 SKILL.md 领域文档。

## Store 文件详细说明

### `[storeName].store.ts` — 业务逻辑

包含以下内容：

1. **状态定义**：使用 Zustand `create` 创建 store
2. **初始状态**：清晰的初始值
3. **Actions**：修改状态的方法，每个方法单一职责
4. **Selectors**（可选）：派生状态的获取方法
5. **异步操作**：使用 React Query 或 Zustand middleware 处理

```typescript
import { create } from 'zustand';
import type { XxxState, XxxActions } from './[storeName].types';

type Store = XxxState & XxxActions;

export const useXxxStore = create<Store>((set, get) => ({
  // 初始状态
  ...initialState,

  // Actions
  someAction: (payload) => {
    set((state) => ({
      // 状态更新逻辑
    }));
  },
}));
```

### `[storeName].types.ts` — 类型定义

包含以下内容：

1. **State 接口**：描述状态的完整结构
2. **Actions 接口**：描述所有操作方法
3. **业务类型**：DTO、枚举、工具类型等

```typescript
/** Store 状态 */
export interface XxxState {
  items: Item[];
  isLoading: boolean;
  error: string | null;
}

/** Store 操作 */
export interface XxxActions {
  fetchItems: () => Promise<void>;
  addItem: (item: Item) => void;
  removeItem: (id: string) => void;
  reset: () => void;
}
```

## 领域文档模板

生成的领域文档（`state/skills/[storeName]/SKILL.md`）应遵循以下结构：

```markdown
---
name: <storeName>-store
description: <Store 的业务描述与使用场景>
metadata:
  author: state-agent
  version: "1.0.0"
---

# <StoreName> Store

## 概述

<Store 的职责和目标>

## 状态结构

| 字段 | 类型 | 说明 |
|------|------|------|
| ... | ... | ... |

## 操作方法

### `<action-name>`
- **用途**: ...
- **参数**: ...
- **副作用**: ...

## 异步数据流

<如果涉及 React Query 或异步操作，描述数据流>

## 设计决策

<记录关键设计决策和原因>

## 使用示例

<在组件中如何使用此 Store 的代码示例>
```

## 参考资料

本技能的 `references/` 目录包含 Store 编写的详细规范和内容要求：

### `references/store-content-spec.md` — Store 内容规范

**概述**：定义了 `[storeName].store.ts` 文件的完整内容要求，包括文件结构组织、状态管理规范、Actions 编写要求、异步处理模式和 Selector 设计规范。

**何时使用**：
- 创建新 Store 时，在编写 `.store.ts` 文件前阅读此规范
- 修改现有 Store 时，检查代码是否符合规范要求
- Code Review 时，作为 Store 代码质量的评判标准

## 规则

- 文档必须使用中文
- `[storeName].store.ts` 和 `[storeName].types.ts` 必须成对创建在同一目录下
- 类型信息必须准确，`.types.ts` 中导出的类型必须与 `.store.ts` 中的实现一致
- 每个操作方法必须包含用途和副作用说明（在领域文档中）
- 异步操作必须描述完整的数据流
- 设计决策部分必须记录"为什么"而非"是什么"
- 不要生成 UI 代码
- 不要在 Store 中直接导入 React 组件
