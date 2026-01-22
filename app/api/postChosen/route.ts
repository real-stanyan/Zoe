// import { NextResponse } from "next/server";
// import { exec } from "child_process";
// import util from "util";
// import sharp from "sharp";

// // 移除不再需要的 fs 和 path 模块
// // import path from "path";
// // import { promises as fs } from "fs";

// const execAsync = util.promisify(exec);

// // --- 1. 算法配置 (保持不变) ---
// const CONFIG = {
//   BRIGHTNESS_THRESHOLD: 45,
//   COLUMN_SPLIT: 0.5,
//   GAP_TOLERANCE: 20,
//   MIN_CARD_HEIGHT: 250,
//   TOP_OFFSET: 300,
//   BOTTOM_OFFSET: 150,
//   MIN_PIXEL_DENSITY: 0.35,
//   ROW_CONTENT_MIN_WIDTH: 15,
// };

// /**
//  * 🕵️‍♀️ 密度核验函数 (保持不变)
//  */
// function validateContentDensity(
//   pixelData: Buffer,
//   width: number,
//   channels: number,
//   bbox: number[]
// ): boolean {
//   const [ymin, xmin, ymax, xmax] = bbox;
//   const boxWidth = xmax - xmin;
//   const boxHeight = ymax - ymin;
//   const totalPixels = boxWidth * boxHeight;
//   if (totalPixels <= 0) return false;

//   let brightPixelCount = 0;
//   const STEP = 5;

//   for (let y = ymin; y < ymax; y += STEP) {
//     for (let x = xmin; x < xmax; x += STEP) {
//       const idx = (y * width + x) * channels;
//       if (idx >= pixelData.length) continue;
//       const brightness =
//         (pixelData[idx] + pixelData[idx + 1] + pixelData[idx + 2]) / 3;
//       if (brightness > CONFIG.BRIGHTNESS_THRESHOLD) {
//         brightPixelCount++;
//       }
//     }
//   }

//   const sampledTotal = totalPixels / (STEP * STEP);
//   const density = brightPixelCount / sampledTotal;
//   return density > CONFIG.MIN_PIXEL_DENSITY;
// }

// /**
//  * 🧹 扫描算法 (保持不变)
//  */
// function scanColumnForPosts(
//   pixelData: Buffer,
//   width: number,
//   height: number,
//   channels: number,
//   xStart: number,
//   xEnd: number
// ) {
//   const posts = [];
//   let inCard = false;
//   let cardStartY = 0;
//   let gapCounter = 0;

//   for (let y = CONFIG.TOP_OFFSET; y < height - CONFIG.BOTTOM_OFFSET; y++) {
//     let brightPixelsInRow = 0;
//     let hasContent = false;

//     for (let x = xStart; x < xEnd; x += 4) {
//       const idx = (y * width + x) * channels;
//       const r = pixelData[idx];
//       const g = pixelData[idx + 1];
//       const b = pixelData[idx + 2];

//       if ((r + g + b) / 3 > CONFIG.BRIGHTNESS_THRESHOLD) {
//         brightPixelsInRow++;
//         if (brightPixelsInRow >= CONFIG.ROW_CONTENT_MIN_WIDTH) {
//           hasContent = true;
//           break;
//         }
//       }
//     }

//     if (inCard) {
//       if (hasContent) {
//         gapCounter = 0;
//       } else {
//         gapCounter++;
//         if (gapCounter > CONFIG.GAP_TOLERANCE) {
//           const cardEndY = y - gapCounter;
//           if (cardEndY - cardStartY > CONFIG.MIN_CARD_HEIGHT) {
//             const bbox = [cardStartY, xStart, cardEndY, xEnd];
//             if (validateContentDensity(pixelData, width, channels, bbox)) {
//               posts.push({ bbox });
//             }
//           }
//           inCard = false;
//           gapCounter = 0;
//         }
//       }
//     } else {
//       if (hasContent) {
//         inCard = true;
//         cardStartY = y;
//         gapCounter = 0;
//       }
//     }
//   }

//   if (
//     inCard &&
//     height - CONFIG.BOTTOM_OFFSET - cardStartY > CONFIG.MIN_CARD_HEIGHT
//   ) {
//     const bbox = [cardStartY, xStart, height - CONFIG.BOTTOM_OFFSET, xEnd];
//     if (validateContentDensity(pixelData, width, channels, bbox)) {
//       posts.push({ bbox });
//     }
//   }

//   return posts;
// }

// // --- 3. API 入口 ---
// export async function POST(req: Request) {
//   let base64Image = null; // 变量名改为 base64Image

//   try {
//     console.log("📸 [Step 1] 正在截屏...");
//     const { stdout: imageBuffer } = await execAsync(
//       "adb exec-out screencap -p",
//       { encoding: "buffer", maxBuffer: 20 * 1024 * 1024 }
//     );

//     const imageInstance = sharp(imageBuffer as Buffer);
//     const metadata = await imageInstance.metadata();
//     const width = metadata.width || 1080;
//     const height = metadata.height || 2400;

//     const { data: pixelData, info } = await imageInstance
//       .ensureAlpha()
//       .raw()
//       .toBuffer({ resolveWithObject: true });

//     const channels = info.channels;

//     console.log(`📊 [Step 2] 像素扫描中...`);

//     const leftPosts = scanColumnForPosts(
//       pixelData,
//       width,
//       height,
//       channels,
//       0,
//       Math.floor(width * CONFIG.COLUMN_SPLIT)
//     );
//     const rightPosts = scanColumnForPosts(
//       pixelData,
//       width,
//       height,
//       channels,
//       Math.floor(width * CONFIG.COLUMN_SPLIT),
//       width
//     );

//     let allPosts = [...leftPosts, ...rightPosts].map((p, index) => ({
//       id: index + 1,
//       ...p,
//     }));

//     console.log(`✅ [Step 3] 最终识别出 ${allPosts.length} 个独立帖子`);

//     let targetCoordinates = null;
//     if (allPosts.length > 0) {
//       const p = allPosts[0];
//       targetCoordinates = {
//         x: Math.round((p.bbox[1] + p.bbox[3]) / 2),
//         y: Math.round((p.bbox[0] + p.bbox[2]) / 2),
//       };
//     }

//     // --- 绘图验证并转 Base64 ---
//     if (allPosts.length > 0) {
//       const svgRects = allPosts
//         .map((post: any) => {
//           const [ymin, xmin, ymax, xmax] = post.bbox;
//           const w = xmax - xmin;
//           const h = ymax - ymin;
//           return `
//             <rect x="${xmin}" y="${ymin}" width="${w}" height="${h}"
//                   fill="none" stroke="#FF0000" stroke-width="6" />
//             <text x="${xmin + 20}" y="${ymin + 60}"
//                   font-size="50" fill="red" font-weight="bold" stroke="white" stroke-width="2">
//               #${post.id}
//             </text>
//           `;
//         })
//         .join("\n");

//       let svgTargetMarker = "";
//       if (targetCoordinates) {
//         const { x, y } = targetCoordinates;
//         svgTargetMarker = `
//           <circle cx="${x}" cy="${y}" r="25" fill="none" stroke="#00FF00" stroke-width="5" />
//           <circle cx="${x}" cy="${y}" r="6" fill="#00FF00" />
//           <line x1="${x - 40}" y1="${y}" x2="${
//             x + 40
//           }" y2="${y}" stroke="#00FF00" stroke-width="4" />
//           <line x1="${x}" y1="${y - 40}" x2="${x}" y2="${
//             y + 40
//           }" stroke="#00FF00" stroke-width="4" />
//           <text x="${x + 40}" y="${
//             y + 10
//           }" font-size="40" fill="#00FF00" font-weight="bold" stroke="black" stroke-width="1">CLICK</text>
//         `;
//       }

//       const svgOverlay = `
//         <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
//           ${svgRects}
//           ${svgTargetMarker}
//         </svg>
//       `;

//       // 生成带标注的 Buffer
//       const annotatedBuffer = await sharp(imageBuffer as Buffer)
//         .composite([{ input: Buffer.from(svgOverlay), blend: "over" }])
//         .jpeg({ quality: 80 }) // 稍微降低质量以减小 Base64 字符串体积
//         .toBuffer();

//       // 🔥 转为 Base64 字符串
//       base64Image = `data:image/jpeg;base64,${annotatedBuffer.toString(
//         "base64"
//       )}`;

//       console.log(`🖼️ [Step 4] 图片已转换为 Base64`);
//     }

//     return NextResponse.json({
//       success: true,
//       data: {
//         count: allPosts.length,
//         posts: allPosts,
//         click_target: targetCoordinates,
//         image_base64: base64Image, // 返回 Base64 字符串而不是 URL
//       },
//     });
//   } catch (error: any) {
//     console.error("🔥 Error:", error);
//     return NextResponse.json(
//       { success: false, error: error.message },
//       { status: 500 }
//     );
//   }
// }
import { NextResponse } from "next/server";
import { exec } from "child_process";
import util from "util";
import sharp from "sharp";

const execAsync = util.promisify(exec);

// --- 1. 算法配置 (保持不变) ---
const CONFIG = {
  BRIGHTNESS_THRESHOLD: 45,
  COLUMN_SPLIT: 0.5,
  GAP_TOLERANCE: 20,
  MIN_CARD_HEIGHT: 250,
  TOP_OFFSET: 300,
  BOTTOM_OFFSET: 150,
  MIN_PIXEL_DENSITY: 0.35,
  ROW_CONTENT_MIN_WIDTH: 15,
};

/**
 * 🕵️‍♀️ 密度核验函数 (保持不变)
 */
function validateContentDensity(
  pixelData: Buffer,
  width: number,
  channels: number,
  bbox: number[]
): boolean {
  const [ymin, xmin, ymax, xmax] = bbox;
  const boxWidth = xmax - xmin;
  const boxHeight = ymax - ymin;
  const totalPixels = boxWidth * boxHeight;
  if (totalPixels <= 0) return false;

  let brightPixelCount = 0;
  const STEP = 5;

  for (let y = ymin; y < ymax; y += STEP) {
    for (let x = xmin; x < xmax; x += STEP) {
      const idx = (y * width + x) * channels;
      if (idx >= pixelData.length) continue;
      const brightness =
        (pixelData[idx] + pixelData[idx + 1] + pixelData[idx + 2]) / 3;
      if (brightness > CONFIG.BRIGHTNESS_THRESHOLD) {
        brightPixelCount++;
      }
    }
  }

  const sampledTotal = totalPixels / (STEP * STEP);
  const density = brightPixelCount / sampledTotal;
  return density > CONFIG.MIN_PIXEL_DENSITY;
}

/**
 * 🧹 扫描算法 (保持不变)
 */
function scanColumnForPosts(
  pixelData: Buffer,
  width: number,
  height: number,
  channels: number,
  xStart: number,
  xEnd: number
) {
  const posts = [];
  let inCard = false;
  let cardStartY = 0;
  let gapCounter = 0;

  for (let y = CONFIG.TOP_OFFSET; y < height - CONFIG.BOTTOM_OFFSET; y++) {
    let brightPixelsInRow = 0;
    let hasContent = false;

    for (let x = xStart; x < xEnd; x += 4) {
      const idx = (y * width + x) * channels;
      const r = pixelData[idx];
      const g = pixelData[idx + 1];
      const b = pixelData[idx + 2];

      if ((r + g + b) / 3 > CONFIG.BRIGHTNESS_THRESHOLD) {
        brightPixelsInRow++;
        if (brightPixelsInRow >= CONFIG.ROW_CONTENT_MIN_WIDTH) {
          hasContent = true;
          break;
        }
      }
    }

    if (inCard) {
      if (hasContent) {
        gapCounter = 0;
      } else {
        gapCounter++;
        if (gapCounter > CONFIG.GAP_TOLERANCE) {
          const cardEndY = y - gapCounter;
          if (cardEndY - cardStartY > CONFIG.MIN_CARD_HEIGHT) {
            const bbox = [cardStartY, xStart, cardEndY, xEnd];
            if (validateContentDensity(pixelData, width, channels, bbox)) {
              posts.push({ bbox });
            }
          }
          inCard = false;
          gapCounter = 0;
        }
      }
    } else {
      if (hasContent) {
        inCard = true;
        cardStartY = y;
        gapCounter = 0;
      }
    }
  }

  if (
    inCard &&
    height - CONFIG.BOTTOM_OFFSET - cardStartY > CONFIG.MIN_CARD_HEIGHT
  ) {
    const bbox = [cardStartY, xStart, height - CONFIG.BOTTOM_OFFSET, xEnd];
    if (validateContentDensity(pixelData, width, channels, bbox)) {
      posts.push({ bbox });
    }
  }

  return posts;
}

// --- 3. API 入口 ---
export async function POST(req: Request) {
  let base64Image = null;

  try {
    console.log("📸 [Step 1] 正在截屏...");
    const { stdout: imageBuffer } = await execAsync(
      "adb exec-out screencap -p",
      { encoding: "buffer", maxBuffer: 20 * 1024 * 1024 }
    );

    const imageInstance = sharp(imageBuffer as Buffer);
    const metadata = await imageInstance.metadata();
    const width = metadata.width || 1080;
    const height = metadata.height || 2400;

    const { data: pixelData, info } = await imageInstance
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const channels = info.channels;

    console.log(`📊 [Step 2] 像素扫描中...`);

    const leftPosts = scanColumnForPosts(
      pixelData,
      width,
      height,
      channels,
      0,
      Math.floor(width * CONFIG.COLUMN_SPLIT)
    );
    const rightPosts = scanColumnForPosts(
      pixelData,
      width,
      height,
      channels,
      Math.floor(width * CONFIG.COLUMN_SPLIT),
      width
    );

    let allPosts = [...leftPosts, ...rightPosts].map((p, index) => ({
      id: index + 1,
      ...p,
    }));

    console.log(`✅ [Step 3] 最终识别出 ${allPosts.length} 个独立帖子`);

    let targetCoordinates = null;
    if (allPosts.length > 0) {
      const p = allPosts[0];
      targetCoordinates = {
        x: Math.round((p.bbox[1] + p.bbox[3]) / 2),
        y: Math.round((p.bbox[0] + p.bbox[2]) / 2),
      };
    }

    // --- 绘图验证并转 Base64 ---
    if (allPosts.length > 0) {
      // 🔥 修改处：生成半透明红色蒙版
      const svgRects = allPosts
        .map((post: any) => {
          const [ymin, xmin, ymax, xmax] = post.bbox;
          const w = xmax - xmin;
          const h = ymax - ymin;
          return `
            <rect x="${xmin}" y="${ymin}" width="${w}" height="${h}" 
                  fill="#FF0000" fill-opacity="0.3" stroke="#FF0000" stroke-width="2" />
            <text x="${xmin + 20}" y="${ymin + 60}" 
                  font-size="50" fill="white" font-weight="bold" stroke="black" stroke-width="2">
              #${post.id}
            </text>
          `;
        })
        .join("\n");

      let svgTargetMarker = "";
      if (targetCoordinates) {
        const { x, y } = targetCoordinates;
        // 🔥 修改处：Target 也增加了半透明光晕效果
        svgTargetMarker = `
          <circle cx="${x}" cy="${y}" r="35" fill="#00FF00" fill-opacity="0.4" />
          <circle cx="${x}" cy="${y}" r="25" fill="none" stroke="#00FF00" stroke-width="4" />
          <circle cx="${x}" cy="${y}" r="6" fill="#00FF00" />
          <line x1="${x - 40}" y1="${y}" x2="${
            x + 40
          }" y2="${y}" stroke="#00FF00" stroke-width="4" />
          <line x1="${x}" y1="${y - 40}" x2="${x}" y2="${
            y + 40
          }" stroke="#00FF00" stroke-width="4" />
          <text x="${x + 40}" y="${
            y + 10
          }" font-size="40" fill="#00FF00" font-weight="bold" stroke="black" stroke-width="1">CLICK</text>
        `;
      }

      const svgOverlay = `
        <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
          ${svgRects}
          ${svgTargetMarker}
        </svg>
      `;

      // 生成带标注的 Buffer
      const annotatedBuffer = await sharp(imageBuffer as Buffer)
        .composite([{ input: Buffer.from(svgOverlay), blend: "over" }])
        .jpeg({ quality: 80 })
        .toBuffer();

      // 🔥 转为 Base64 字符串
      base64Image = `data:image/jpeg;base64,${annotatedBuffer.toString(
        "base64"
      )}`;

      console.log(`🖼️ [Step 4] 图片已转换为 Base64 (半透明蒙版模式)`);
    }

    return NextResponse.json({
      success: true,
      data: {
        count: allPosts.length,
        posts: allPosts,
        click_target: targetCoordinates,
        image_base64: base64Image,
      },
    });
  } catch (error: any) {
    console.error("🔥 Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
