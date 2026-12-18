# 九霄云阙 · 天枢 | 星汉 · 三灵

一段 90 秒的三重天地漫游。全片共 22 镜，从人间水市的晨光、游鲤灯与长桥，升入蛟龙、丹顶鹤出没的云涧，随凌霄宝船望向银河和云鲸，最终抵达九重天宫。实时漫游和成片共用场景、时间轴与相机曲线。

**[下载离线漫游版](https://github.com/Cisiyuan/Jiuxiao-ThreeJS/releases/latest/download/Jiuxiao-Offline.zip)** · [下载源码](https://github.com/Cisiyuan/Jiuxiao-ThreeJS/archive/refs/heads/main.zip)

## 自由飞行

解压 Jiuxiao-Offline.zip，双击「打开漫游.html」，建议使用开启硬件加速的桌面版 Edge 或 Chrome。首次启动需要加载材质和编译着色器，画面默认停在第 19 秒。

按 **F** 或点右上角「自由飞行」，按住鼠标拖动画面转头。想先看云海，可以按 **E** 升高，再按 **W** 飞向远山。迷路时按 **F** 回到原镜头，按 **Home** 从头播放 90 秒漫游。

| 操作 | 按键 |
| --- | --- |
| 前进、后退、左移、右移 | W、S、A、D 或方向键 |
| 上升、下降 | E、Q |
| 加速 | 按住 Shift 移动 |
| 转动视角 | 按住鼠标拖动 |
| 切换自由飞行与原镜头 | F |
| 播放或暂停 | 空格 |
| 上一镜、下一镜 | [ 和 ] |
| 定位蛟龙、仙鹤、云鲸 | Z、X、C |
| 显示或隐藏界面、保存截图 | H、P |

如果画面卡顿，先在右上角切到「流畅」画质。离线版不含音乐。

## 从源码预览

使用源码时，在仓库根目录执行 `python -m http.server 8120 --bind 127.0.0.1 --directory site`，然后访问 http://127.0.0.1:8120/ 。请勿直接双击 site/index.html。

公开版保持终版的场景几何、飞舟修复和 22 镜路线，使用可复算的 sRGB 显示曲线。运行 `node gi/public-display.mjs` 可重建查找表。文件名 agx.lut 沿用原接口。原片的 Blender AgX 查找表未随包分发，色彩与原片有差异。已有本地 Blender 色彩配置的用户可自行用 gi/display.py 生成对应表。下文的影片测量和审片记录来自原片。

## 飞舟修复记录

第 10、11 镜从 31 秒到 39 秒。两镜中金属、舱板和屋瓦原先按世界坐标采样做旧纹理。船飞行时，同一表面不断采到不同斑纹，反光也随之闪动。修复后，纹理跟随船身和转子，云影和照明仍按世界坐标计算。金属微表面增加远距过滤。修改位于 `site/js/ark.js`、`site/js/patina.js`、`site/js/lens.js` 和 `film/lens.js`，由相机切点控制。

两镜各取连续 43 帧，跟踪 105 个全船位置和 193 个近景位置。2K 视频中这两组位置的平均逐帧亮度变化分别下降 87.1% 和 86.0%。1080p 中分别下降 84.3% 和 83.6%。这反映所测局部的运动稳定性。最终影片替换了编号 1116 至 1403 的 288 帧，其余 2,952 帧逐包校验相同。


## 三灵和镜头

| 镜头 | 关注位置 | 场景构造 |
| --- | --- | --- |
| 06 · 蛟龙出涧 | 17–21 秒 | 151 节脊骨按固定间隔弯曲，头部单角后掠。眼眶、虹膜、闭合线、上下颌、鳍棘与颈部护甲分别建模。眼神、张颌和爪部随探身过程变化。见 `site/js/dragon.js`。 |
| 07 · 鹤唳云霄 | 21–24.5 秒 | 6 只丹顶鹤按不同展翼节奏飞行。主鹤的头颈、胸腹连续成形，每翼 14 个骨骼控制点驱动腕部、羽轴和分层飞羽。见 `site/js/cranes.js`。 |
| 14–15 · 云鲸 | 48.5–57.5 秒 | 加密弧形吻端和喉褶区域，胸鳍贴合身侧，尾鳍和胸鳍分开摆动。珠母皮肤的纹理与发光沟槽共同形变。见 `site/js/leviathan.js`。 |

`site/js/beasts.js` 提供蒙皮、截面与材质工具。`site/js/life.js` 负责蛟龙出场，`site/js/pilots.js` 负责鹤群、云鲸和飞舟轨迹。镜头名按实时界面的原表列在文末。影片章节 06 和 15 用「蛟龙出涧」和「星纹云鲸」标识同一内容。

对照原作形态时参考了[陈容《九龙图》局部](https://upload.wikimedia.org/wikipedia/commons/c/c6/Nine_Dragons%2C_detail%2C_Song_Dynasty.jpg)的脊线和云气、[丹顶鹤飞行照片](https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Grus_japonensis_-Hokkaido%2C_Japan_-flying-8.jpg/960px-Grus_japonensis_-Hokkaido%2C_Japan_-flying-8.jpg)的翼形。角色与动作均由代码生成。

## 星汉的结构

- `site/js/galaxy.js` 按固定种子生成三维星点和星团。成片使用 2,064,000 个星点。实时模式分三档使用 684,000、1,324,000 或 2,064,000 个星点。近处星团和远处恒星的数量级与运动幅度不同。镜头对场景深度进行检测，遮住楼阁和船身背后的星点。
- 远处的银河带通过视线与包围场景的天球求交，按银经和银纬计算辉光与尘埃吸收。近处的旋臂在有厚度的倾斜星盘上分布，星点与体积介质共用扭转和起伏函数。全部由代码生成。参考[欧洲南方天文台的银河全景](https://www.eso.org/public/images/eso0932a/)观察明暗关系。没有把参考图作为天空材质。
- `site/js/lens.js` 和 `film/lens.js` 分别控制实时显示与影片输出。HDR 线性合成在显示变换前完成。环境光、静态间接光、实时阴影、体积散射和局部反射共同参与照明。原片显示变换使用预先计算的 AgX 查找表。
- `site/js/pilots.js` 调整六翼宝船经过星团的航线。相机曲线和剪辑点沿用天枢版。`site/js/ark.js`、`site/js/patina.js` 负责舱灯、金属和木构。`site/js/aquila.js` 和 `site/js/corona.js` 包含分野星盘、铜嵌星图和灯窗。阵台纹样为原创装饰。
- `site/js/waters.js` 与 `site/js/land.js` 处理下界水面与山谷水系。上界银河没有水面网格、瀑布、浪花、船尾水痕或水上倒影。

## 审看与改动

天枢原版的三轮独立盲审已结束。以下分开记录盲审和后续自检。

| 阶段 | 发现与处理 |
| --- | --- |
| 独立盲审一 | 天河有重边，鲸眼和胸鳍生硬，广场人群和近处石阶重复。调整河流高光、鲸身轮廓、群像分布与门廊受光。 |
| 独立盲审二 | 远处分流截断、鲸身出现亮斑，崖底过尖，双塔亮度失衡。细化水边与雾层，重新接合鲸鳍，增加岩壁风化与远塔空气透视。 |
| 独立盲审三 | 未通过。崖壁共享法线归属错误造成露白，水幕断线，鳍缘和船舷生硬。修正地形分组与法线，调整瀑布、星纹、船舷和甲板细节，复拍时再修掉远山拉伸。 |
| 星汉自检 | 第 12、13、18 镜将普通悬河改成有厚度的银河，反复校对尘带、旋臂及银心曝光，分开控制湖面高光与飞舟灯光。 |
| 三灵自检 | 对第 6、7、15 镜按原机位对照。从轮廓入手重构蛟首、鹤翼与鲸吻，细化骨骼运动，再检查鳞片反光、羽缘、鲸皮微起伏和符纹亮度。保留原剪辑点。 |

`node actors.mjs` 可独立核对三个主角的几何、蒙皮权重、姿态和鹤翼的投影范围。主角自身的完整几何统计为蛟龙 892,686 个三角形，单只丹顶鹤 288,388 个，云鲸 410,840 个。统计不含周围建筑、重复阴影或反射绘制。实际可见面数与相机位置有关。

工程采用艺术化缩尺，使银河的旋臂能穿过仙都。天体距离、体积吸收和星光回照按场景比例设计，不用于天文模拟。静态场景沿用最多五次反弹的间接光数据，载入检查共匹配 671 组，未匹配 0 组。新增星光与动态船体使用实时体积积分及近似的局部补光，没有重烘整座城市。实时模式根据分辨率和显卡性能降采样，运动时的景深、反射、星雾和抗锯齿会与成片有差异。鳞纹、发光纹样和部分远山轮廓仍保留艺术化处理。

## 从源码运行

在解压后的项目根目录使用 Node.js 24。浏览单文件不需要安装开发工具。开发命令需要安装包中的开发依赖。

```powershell
npm install
npm run check
node actors.mjs
npm run pack
npm run verify
```

- `npm run check` 仅计算 3,240 个相机姿态、镜头切点和视角变化，不出图。
- `npm run pack` 生成可离线双击的「打开漫游.html」。也可在 `site` 文件夹中运行 `python -m http.server 8120 --bind 127.0.0.1` 后访问 `http://127.0.0.1:8120/`。
- `npm run verify` 调用本机 Edge 在离线测试模式下检查资源、镜头快捷键、自由移动、法线和顶点属性，不播放影片。已生成的 LUT、光照与纹理都在 `site/data` 里。

### 重现同机位静帧

离线帧输出需要本机 Edge、NVIDIA 硬件加速、WebGL 2 浮点渲染目标。下方命令在项目根目录运行，使用 PowerShell。请使用空的工作目录，修改几何或镜头后也要切换工作目录，避免复用旧缓存。

```powershell
$env:JIUXIAO_WORK = Join-Path $PWD 'film/build'
node film/render.cjs --compare 684 819 2007
$folder = Join-Path $env:JIUXIAO_WORK 'compare-1920-16-8-2-144'
foreach ($num in 684,819,2007) {
  $frame = '{0:D4}' -f $num
  ffmpeg -v error -nostdin -f rawvideo -pixel_format x2rgb10le -video_size 1920x1080 -i "$folder/$frame.rgb10" -vf 'vflip,format=gbrp16le,scale=1920:-2:flags=lanczos,format=rgb24' -frames:v 1 "$folder/$frame.png"
}
```

`--compare` 将动作定在所选帧内的 0.75 位置，积分 16 个采样，按 8 次日照、2 次镜面更新和 144 步体积积分生成静帧。`--preview` 采用相同的预览规格，并在快门内采样动画，写入单独的 `preview-1920-16-8-2-144` 文件夹。二者和影片的时间采样略有差异。

### 复现 2K 成片

下面的命令会重新计算整部影片。使用 Python 3.10 或更新版本，以及带 zscale 和 hevc_nvenc 的 FFmpeg。渲染和编码在 Windows 上测试。预留至少 55 GB 可用空间。帧缓存约占 47.8 GB，可用环境变量 `JIUXIAO_WORK` 改到其他磁盘。

```powershell
$env:JIUXIAO_WORK = Join-Path $PWD 'film/build'
$env:W = '2560'
$env:N = '24'
$env:L = '12'
$env:M = '6'
$env:LAYERS = '144'
$env:FF = (Get-Command ffmpeg).Source
node film/render.cjs 0-3239
if ($LASTEXITCODE -ne 0) { throw 'Render failed' }
python film/encode.py
```

每帧采用 24 个时间、镜头和像素位置组合采样。第 2 镜游鲤灯的浅景深特写加倍到 48 个。每帧 12 次光照更新、6 次水面反射更新。影片按原生 2560 × 1440 输出。编码前先将自下而上的 10 位 RGB 帧翻正，再转成 BT.709 有限范围 10 位 4∶2∶0，使用 NVENC P7 编码和 hvc1 标识。章节列表在 `film/chapters.txt`，各镜开头请求 IDR 关键帧。

中断时，重新运行同一个渲染命令会跳过尺寸匹配且有 `.ok` 标记的帧。编码器从编号 0 顺序读入，完成后写出 `$env:JIUXIAO_WORK/final_ready.mp4`。已存在 `rendering.mp4` 或 `final_ready.mp4` 时会停止，防止覆盖已有文件。故障记录见工作目录下的 `hevc.log`、`encode.log` 和帧文件夹中的 `render.log`。

### 资源说明

`gi/` 保存了原场景光照预计算脚本，`fibres.py` 是码头材质生成工具。运行工程无须重新烘焙或生成 LUT。若修改城市主体的几何或场景组织，请同步检查 `gi/world.mjs` 和 `site/js/indirect.js` 中的接收物匹配。星汉、空港与飞舟的动态光不在静态烘焙范围内。

## 镜头表

| 镜号 | 起止秒数 | 镜名 | 景别 |
| --- | --- | --- | --- |
| 01 | 0–3.5 | 初霁 | 全景 |
| 02 | 3.5–6.5 | 游鲤灯 | 特写 |
| 03 | 6.5–10.5 | 烟火水市 | 中景 |
| 04 | 10.5–13.5 | 汲水 | 近景 |
| 05 | 13.5–17 | 仪象台 | 仰拍 |
| 06 | 17–21 | 白龙出涧 | 远景 |
| 07 | 21–24.5 | 鹤唳云霄 | 近景 |
| 08 | 24.5–28 | 云桥入山 | 全景 |
| 09 | 28–31 | 鸣霄钟 | 特写 |
| 10 | 31–35.5 | 凌霄宝船 | 中景 |
| 11 | 35.5–39 | 龙首舷楼 | 近景 |
| 12 | 39–43.5 | 银河入阙 | 大远景 |
| 13 | 43.5–48.5 | 御风逐星 | 中景 |
| 14 | 48.5–54 | 云鲸凌虚 | 全景 |
| 15 | 54–57.5 | 星纹龙文 | 特写 |
| 16 | 57.5–62.5 | 群星朝阙 | 远景 |
| 17 | 62.5–66.5 | 回风廊 | 穿行 |
| 18 | 66.5–71.5 | 俯临八荒 | 俯视 |
| 19 | 71.5–75.5 | 悬城星阵 | 中远景 |
| 20 | 75.5–79.5 | 丹凤朝阳 | 近景 |
| 21 | 79.5–84.5 | 九阶金庭 | 全景 |
| 22 | 84.5–90 | 天枢大明 | 正面全景 |

## 软件与素材归属

[Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 及相关加载器采用 MIT 许可。版权及许可全文见 `site/lib/LICENSE`，再分发时请保留。

[AgX 原作](https://github.com/sobotka/AgX) 来自 Troy Sobotka。Blender 的 [AgX 版本](https://github.com/EaryChow/AgX) 由 Zijun Eary Zhou、Mark Faderbauer 和 Sakari Kapanen 进一步开发。

下列环境与材质来自 Poly Haven，采用 [CC0](https://polyhaven.com/license)。`dawn.hdr` 对应 Kloppenheim 06，`wall.jpg` 和 `wall-n.jpg` 对应 Stone Wall。

| 作者 | 资产 |
| --- | --- |
| Greg Zaal、Jarod Guest | [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) |
| Charlotte Baglioni、Dario Barresi | [Stone Wall](https://polyhaven.com/a/stone_wall) |
| Dimitrios Savva、Dario Barresi | [Bark Willow](https://polyhaven.com/a/bark_willow) |
| Dimitrios Savva | [Granite Wall](https://polyhaven.com/a/granite_wall)、[Seaworn Stone Tiles](https://polyhaven.com/a/seaworn_stone_tiles) |
| Amal Kumar | [Marble Cliff 02](https://polyhaven.com/a/marble_cliff_02)、[Marble Cliff 04](https://polyhaven.com/a/marble_cliff_04)、[Red Plaster Weathered](https://polyhaven.com/a/red_plaster_weathered)、[Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) |
| Rob Tuytel | [Ceramic Roof 01](https://polyhaven.com/a/ceramic_roof_01)、[Mossy Rock](https://polyhaven.com/a/mossy_rock)、[Rough Wood](https://polyhaven.com/a/rough_wood)、[White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01) |
| colormass、Rico Cilliers | [Hessian 380](https://polyhaven.com/a/hessian_380)、[Rough Linen](https://polyhaven.com/a/rough_linen) |
| Rico Cilliers | [Lichen Rock](https://polyhaven.com/a/lichen_rock) |

## 授权范围

本仓库中项目贡献者有权授权的代码使用 MIT 许可，见 LICENSE。Three.js 与加载器保留 site/lib/LICENSE。第三方素材依各自许可，见上表。源码未附音乐、视频、私人记录或开发技能。
