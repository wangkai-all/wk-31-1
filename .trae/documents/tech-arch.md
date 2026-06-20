## 1. 架构设计

```mermaid
graph TD
    UI["主界面层 (React)"] --> STATE["状态管理层 (Zustand)"]
    STATE --> RECORDER["录制捕获模块"]
    STATE --> SELECTOR["选择器策略模块"]
    STATE --> TEMPLATE["脚本模板引擎"]
    STATE --> TIMELINE["时间线编辑器"]
    RECORDER --> IFRAME["沙箱 iframe"]
    SELECTOR --> STATE
    TEMPLATE --> EXPORT["导出模块"]
    TIMELINE --> STATE
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript@5 + Vite@5
- **样式方案**：TailwindCSS@3 + CSS Variables
- **状态管理**：Zustand（轻量级，适合工具类应用）
- **拖拽排序**：@dnd-kit/core + @dnd-kit/sortable
- **代码高亮**：prismjs / react-simple-code-editor
- **YAML 处理**：yaml
- **图标库**：lucide-react
- **初始化工具**：npm create vite@latest

## 3. 目录结构

```
src/
├── components/
│   ├── Toolbar/           # 顶部工具栏
│   ├── Recorder/          # 录制区域（iframe + 地址栏）
│   ├── Timeline/          # 时间线编辑器
│   ├── CodePreview/       # 代码预览区
│   └── common/            # 通用组件
├── modules/
│   ├── recorder/          # 录制捕获模块
│   │   ├── types.ts
│   │   ├── iframeRecorder.ts
│   │   └── eventCapturer.ts
│   ├── selector/          # 选择器策略模块
│   │   ├── types.ts
│   │   ├── selectorGenerator.ts
│   │   └── strategies.ts
│   ├── template/          # 脚本模板引擎
│   │   ├── types.ts
│   │   ├── playwrightTemplate.ts
│   │   ├── puppeteerTemplate.ts
│   │   └── codeGenerator.ts
│   └── timeline/          # 时间线编辑器逻辑
│       ├── types.ts
│       └── timelineStore.ts
├── store/
│   └── useAppStore.ts     # 全局状态管理
├── types/
│   └── index.ts           # 共享类型定义
├── utils/
│   ├── export.ts          # 导出工具
│   └── helpers.ts         # 通用工具函数
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 核心模块接口定义

### 4.1 录制捕获模块

```typescript
// modules/recorder/types.ts
export type EventType = 'click' | 'input' | 'select' | 'navigate' | 'scroll' | 'assertion' | 'wait';

export interface RecordedStep {
  id: string;
  type: EventType;
  timestamp: number;
  url?: string;
  selector?: string;
  value?: string;
  scrollTop?: number;
  scrollLeft?: number;
  assertion?: AssertionConfig;
  waitConfig?: WaitConfig;
  meta?: {
    tagName?: string;
    textContent?: string;
    placeholder?: string;
  };
}

export interface AssertionConfig {
  type: 'text' | 'visible' | 'url';
  expectedValue: string;
  selector?: string;
}

export interface WaitConfig {
  type: 'networkIdle' | 'timeout';
  timeout?: number;
}
```

### 4.2 选择器策略模块

```typescript
// modules/selector/types.ts
export interface SelectorStrategy {
  name: string;
  priority: number;
  generate: (element: Element) => string | null;
}

export interface SelectorResult {
  selector: string;
  strategy: string;
  confidence: number;
}
```

### 4.3 脚本模板引擎

```typescript
// modules/template/types.ts
export type TargetFramework = 'playwright' | 'puppeteer';
export type OutputFormat = 'javascript' | 'yaml';

export interface TemplateConfig {
  framework: TargetFramework;
  format: OutputFormat;
  options?: {
    headless?: boolean;
    browserType?: 'chromium' | 'firefox' | 'webkit';
  };
}
```

### 4.4 时间线状态

```typescript
// store/useAppStore.ts
export interface AppState {
  // 录制状态
  isRecording: boolean;
  isPaused: boolean;
  currentUrl: string;
  
  // 步骤列表
  steps: RecordedStep[];
  selectedStepId: string | null;
  
  // 导出配置
  exportConfig: TemplateConfig;
  
  // 操作方法
  startRecording: () => void;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  addStep: (step: Omit<RecordedStep, 'id' | 'timestamp'>) => void;
  updateStep: (id: string, updates: Partial<RecordedStep>) => void;
  deleteStep: (id: string) => void;
  reorderSteps: (startIndex: number, endIndex: number) => void;
  insertAssertion: (afterStepId: string, assertion: AssertionConfig) => void;
  insertWait: (afterStepId: string, waitConfig: WaitConfig) => void;
  setCurrentUrl: (url: string) => void;
  setExportConfig: (config: Partial<TemplateConfig>) => void;
  clearAll: () => void;
  generateCode: () => string;
}
```

## 5. 模块职责划分

### 5.1 录制捕获模块 (modules/recorder)

- `iframeRecorder.ts`：管理 iframe 沙箱，注入事件监听脚本
- `eventCapturer.ts`：捕获各类用户事件并转换为标准步骤格式
- 事件类型：click（点击）、input（输入）、select（下拉选择）、navigate（导航）、scroll（滚动）

### 5.2 选择器策略模块 (modules/selector)

- `strategies.ts`：定义多种选择器生成策略
  - data-testid 优先策略
  - id 策略
  - class 策略
  - 属性策略（name、placeholder等）
  - 层级路径策略（nth-child）
- `selectorGenerator.ts`：按优先级尝试各策略，返回最佳选择器

### 5.3 脚本模板引擎 (modules/template)

- `playwrightTemplate.ts`：Playwright 代码模板
- `puppeteerTemplate.ts`：Puppeteer 代码模板
- `codeGenerator.ts`：根据步骤列表和配置生成最终代码

### 5.4 时间线编辑器 (components/Timeline)

- 步骤列表展示
- 拖拽排序（@dnd-kit）
- 步骤编辑面板
- 断言插入
- 等待策略配置

## 6. 技术关键点

### 6.1 沙箱 iframe 安全

- 使用 `sandbox="allow-scripts allow-same-origin"` 限制权限
- 通过 `srcdoc` 注入录制脚本，避免跨域问题
- 使用 `postMessage` 进行父子窗口通信

### 6.2 选择器优先级策略

```
优先级从高到低：
1. data-testid / data-test-id / data-test
2. id 属性
3. name 属性（表单元素）
4. aria-label / aria-labelledby
5. class 组合（尽量唯一）
6. 标签名 + 属性组合
7. 层级路径（:nth-child）
```

### 6.3 代码生成模板示例

**Playwright JavaScript:**
```javascript
const { test, expect } = require('@playwright/test');

test('recorded test', async ({ page }) => {
  await page.goto('{{url}}');
  {{#each steps}}
  {{> playwrightStep this}}
  {{/each}}
});
```

**Puppeteer YAML:**
```yaml
title: Recorded Test
steps:
  - action: navigate
    url: {{url}}
{{#each steps}}
  - {{> puppeteerYamlStep this}}
{{/each}}
```

## 7. 依赖清单

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.5.0",
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.0",
    "lucide-react": "^0.344.0",
    "prismjs": "^1.29.0",
    "react-simple-code-editor": "^0.13.0",
    "yaml": "^2.3.4"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/prismjs": "^1.26.0",
    "@vitejs/plugin-react": "^4.2.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```
