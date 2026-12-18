# 来源与许可 / Credits

## 车辆 3D 模型

### 小米澎程 N70 Max / N90 Max

2026 年 12 月 18 日核对小米汽车公开配置器的两台 Max 展车，模型版本均为 `26.0.14`。

| 车型 | 选配页面 | 外观网格 | 轮组 |
| --- | --- | --- | --- |
| N70 Max 五座四驱 | [小米汽车 N70 Max](https://www.xiaomiev.com/configurator/select?goodsId=900020768&itemId=500042036&ssuId=600147044&type=3d) | `kunlun_n70` | 21 英寸光辐，`ACAL25` |
| N90 Max 七座 | [小米汽车 N90 Max](https://www.xiaomiev.com/configurator/select?goodsId=900020450&itemId=500042050&ssuId=600147081&type=3d) | `kunlun_n90` | 21 英寸棱镜，`ACAL17` |

保留配置器里各车的外观比例和常规车顶。外观网格按材质合并，场景辅助物、内饰和未选轮组已移除。模型用本项目的量化格式压缩，贴图转为本地 WebP，调整了玻璃、漆面反光和灯罩。车身设计、配置器模型和标识的权利属于原权利人。仅用于本项目的学习及非商业展示。

### SU7

- [《SU7》](https://sketchfab.com/3d-models/su7-7296a91633d74c6eb113010e2ed75eda) 由 [s1657270997](https://sketchfab.com/s1657270997) 发布，采用 [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) 许可。发布时请保留作者、来源、许可链接和修改说明。
- 使用 [alphardex/su7-replica](https://github.com/alphardex/su7-replica/tree/master/public/mesh) 的 Meshopt / WebP 版本，文件取自 [Yechuanjie/xiaomi-su7 的资源目录](https://github.com/Yechuanjie/xiaomi-su7/tree/f91208a50cd686cf66fb29df2b40841c20fbbf0f/public/models/mesh)。
- 本项目使用 [`tools/prepare-su7.mjs`](../tools/prepare-su7.mjs) 保留外观和轮组，调整坐标、尺寸、光照与材质，重新编码几何数据。运行时拆分四个车轮，按车身表面采样生成星尘。作者和授权链接也保存在入场页页脚和 `su7-model.json` 中。
- 纪念卡中的 SU7 车辆画面来自项目运行时使用的模型与车漆效果，属于本项目在雪夜场景中的预渲染展示，并不代表官方配置器截图。

### YU7

- **来源页面**：小米汽车官网 YU7 配置器
  <https://www.xiaomiev.com/configurator/select-version?goodsId=500015457>
- **实际公开资产**：
  - `https://s1.xiaomiev.com/activity-outer-assets/bundle_yu7/PC/26_0_02/ConfigTable.json`
  - `https://s1.xiaomiev.com/activity-outer-assets/bundle_yu7/PC/26_0_02/assets.mi`
  - 以及配置器组件在浏览器中解密后生成的材质与贴图。
- **模型版本**：`26.0.02`（YU7 GT 选配展车）。2026-12-17 通过公开配置器页面访问，无需登录。
- **提取方式**：`tools/extract-official-yu7.mjs` 使用 Playwright + Chrome DevTools Protocol 定位页面公开 Webpack 模块中的实时 `AR` 视图实例，只读取此时已加载到本机的可见车身对象，烘焙到局部坐标并按材质合并；随后 `tools/prepare-model.mjs` 清理未使用的 trim / 占位三角形 / 辅助网格 / 压缩 Alpha 依赖贴图，生成 `public/model/` 下的紧凑文件。
- **遵循原则**：仅用于学习与非商业粉丝概念；没有绕过登录或付费。© 小米汽车科技有限公司。YU7、Xiaomi、相关图形标识均为其权利人商标。本项目与小米公司没有关联，也未获其背书。

## 车漆

### 小米澎程

对照官方 [N70](https://www.xiaomiev.com/skynomad/n70) 和 [七座 N90 Max](https://www.xiaomiev.com/skynomad/n90) 展示页以及实际选配页。黑色按选配页写作「曜石黑」。另据 [N90 Max 上市时的七色清单](https://www.autohome.com.cn/news/202609/1317013.html) 保留当前选配页未列的蝴蝶谷蓝。两车共用色卡取自 N70，酒红取自 N90 Max。

| 车漆 | 官网圆形色卡中心区域均值 | 雪夜车身基色 |
| --- | --- | --- |
| 蝴蝶谷蓝 | `#1e5980` | `#206493` |
| 远山青 | `#49656c` | `#52777f` |
| 火山灰 | `#36383d` | `#383b41` |
| 冷卡其 | `#b7b2a3` | `#b5ae9c` |
| 珍珠白 | `#ced1d7` | `#d8dadd` |
| 曜石黑 | `#131519` | `#111317` |
| 酒红 | `#37151d` | `#641c2c` |

取样覆盖色卡半径内侧约 79% 的区域，避开圆形边缘和选中描边。英文名为项目内译名。车身基色、高光及环境色均经过夜景调校，未经实车色彩校准。

### SU7

车漆中文名来自小米汽车[首代 SU7 参数配置表](https://s1.xiaomiev.com/activity-outer-assets/0328/env/SU7%E5%8F%82%E6%95%B0%E9%85%8D%E7%BD%AE%E8%A1%A8328.pdf)第 1 页。色卡、车身颜色、环境光及文案为本项目的夜景效果设计，未经过实车色彩校准。

### YU7

- **来源**：小米汽车官网 YU7 配置器 API 返回的配置树（`queryConfiguratorProduct` 的公开前端数据，`car-configurator/get` + `versionList`），2026-12-17。
- **YU7 Max 的 8 款车漆**（`ssuId=600019694`）：靛石绿、宝石绿、钛金属色、火山灰、车厘子红、霞光紫、流金粉、珍珠白。
- **影青色 / Shadow Teal**：小米汽车官微 2025-07-04 公布的三款新配色之一（与丹霞紫、深海蓝同时），灵感源自影青瓷。当前配置器已不列；色卡 `#b5cad1` 取自官方海报色卡区域均值（参考报道：<https://www.gamersky.com/tech/202507/1955761.shtml>）。
- 色卡采样自官方 `configValueImage.mainUrl` 的圆形色卡。具体色值表与说明见根目录 [`README.md`](../README.md#官方车漆数据)。
- 「钛金属色」名字来自官网当前写法（页面导航里也出现过「钛金属」简称，本页统一使用官方色卡上的「钛金属色」）。

## 字体（SIL Open Font License 1.1）

| 字体 | 用途 | 许可文件 |
| --- | --- | --- |
| Italiana | 序号、拉丁装饰字与数字 | `public/fonts/licenses/Italiana-OFL.txt` |
| Noto Serif SC | 中文大标题与主题文案 | `public/fonts/licenses/NotoSerifSC-OFL.txt` |
| Manrope | 正文、标签与界面 | `public/fonts/licenses/Manrope-OFL.txt` |
| Cormorant Garamond | 「第 N 个圣诞节」的大号斜体数字 | `public/fonts/licenses/CormorantGaramond-OFL.txt` |
| Ma Shan Zheng（马善政） | 仪式、右上角问候和纪念卡祝福的手写笔触（按项目用字裁成 woff2 子集约 303 KiB） | `public/fonts/licenses/MaShanZheng-OFL.txt` |

字体文件由 Google Fonts / Fontsource 的公开 woff2 子集提供，均随仓库本地打包，不依赖运行时 CDN。
Noto Serif SC 的 woff2 子集由 [Google Fonts 的 Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 裁剪，包含圣诞开场和来信正文用字。
Ma Shan Zheng 的 woff2 子集由项目已有的 `tools/film/ma.ttf` 使用 fontTools 裁剪而来，覆盖仪式、随机祝福、纪念卡和车主称呼所需的汉字。字体文件随仓库本地打包，不依赖运行时 CDN。

## 代码与库

- [Three.js](https://threejs.org/) 0.170 — MIT；只使用核心模块（没有引入 postprocessing / Bloom）。
- [Vite](https://vite.dev/) 6 — MIT。
- [Playwright Core](https://playwright.dev/) — Apache-2.0，仅用于本地自动化测试与截图。
- 入场大厅的 2D 雪、3D 粒子、星空、影棚环境、界面与动效均为本项目原创实现。
- 背景音乐：参考 [Galaxy Christmas Tree](https://zwxll.github.io/galaxy-christmas-tree/) 的自制合成曲目数据（*Jingle Bells Pop* / *Silent Night Starlight* / *We Wish You Swing* 的旋律、和弦、贝斯、速度），由 `src/audio.js` 用 Web Audio 实时合成；不包含录音文件。
- 烟花音效：9 个 mp3 采样（lift / burst / burst-small / crackle）来自同一参考站公开的 `audio/fireworks/`：<https://zwxll.github.io/galaxy-christmas-tree/audio/fireworks/>，保存在 `src/audio/fireworks/`，用于本粉丝概念页；若原作者要求可移除。

## 视觉参考

- [Galaxy Christmas Tree](https://zwxll.github.io/galaxy-christmas-tree/)（zwxll）—— V4.2 圣诞树重做的视觉方向参考：发光粒子、螺旋花环与波浪裙边；V7.5 起还引用了其公开的烟花 mp3 采样，并按其曲目数据用 Web Audio 重新实现三首背景音乐。视觉部分只参考观感与粒子组织思路，未复制代码或着色器。
- 用户提供的小米 logo 参考图—— V6 的 MI 造型烟花按其轮廓比例与橙 / 暖白色取样，仅以程序生成的粒子点阵重现，没有使用官方矢量或位图素材；Xiaomi、mi 等标识的权利属于其权利人。
