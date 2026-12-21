# 模境交付 · Mustar Order Desk

面向 3D 打印定制团队的订单协作原型。客户从微信打开 H5，提交需求描述和参考图、确认交付方案、下载 STL。服务商在订单工作台核对需求、生成样件和质检，再把方案发给客户。

## 演示入口

| 入口 | 路径 | 功能 |
| --- | --- | --- |
| 客户首页 | `/` | 浏览定制品类，提交文字、图片或两者 |
| 客户订单示例 | `/?order=M-1045` | 查看预览、报价和交期，确认方案或申请修改 |
| 3D 服务商工作台 | `/?view=workbench` | 检查需求、请客户补资料、生成样件、质检和发布方案 |
| 全局任务中控 | `/?view=control` | 从管理员演示入口查看所有订单的进度、下一步和负责方 |

在服务商工作台打开「工作室桌面标牌」，可以依次体验 **检查需求 → 确认规格 → 生成样件 → 质检并发布 → 客户确认 → 下载 STL**。客户申请修改后，订单回到待检查。

## 本地运行

需要 **pnpm** 和 **Bun**，无需安装项目依赖。在仓库根目录运行：

```bash
pnpm dev
```

默认访问 [http://localhost:3000/](http://localhost:3000/)。构建和预览静态文件：

```bash
pnpm build
pnpm preview
```

预览需要 Python 3，默认地址为 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。构建文件位于 `dist/`。

## GitHub Pages

在仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。推送到 `main` 后，[发布工作流](.github/workflows/pages.yml) 会执行 `pnpm build` 并部署 `dist/`。也可在 Actions 手动运行 **Deploy GitHub Pages**。

部署完成后，站点入口为 [https://dethan3.github.io/mustar-order-desk/](https://dethan3.github.io/mustar-order-desk/)。工作台和中控的路径可直接接在该地址之后。

## 当前原型的边界

- 订单和参考图片保存在浏览器本地。同一浏览器可以演示客户与服务商的联动。
- 模型生成使用带安装槽和加强筋的参数化 STL 样件。真实建模由独立 AI 服务提供。
- 管理员页面使用演示入口。正式接单需要后端提供身份权限、订单同步和文件存储，由后端持有 AI 服务 Token。

更多说明见 [系统架构](ARCHITECTURE.md)。
