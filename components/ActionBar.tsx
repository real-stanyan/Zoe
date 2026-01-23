"use client";

import { useState, useEffect } from "react";
import { MdNotStarted } from "react-icons/md";
import { useGeneration } from "@/context/GenerationContext";
import Position from "@/lib/position";
import { Input } from "./ui/input";

const ActionBar = () => {
  const {
    setThinking,
    setResult,
    setIsLoading,
    isLoading,
    clearAll,
    // setScreenshot, // 不再需要单独设置图片状态
  } = useGeneration();

  // 提示词状态
  const [
    searchKeywordOptimizationsystemPrompt,
    setSearchKeywordOptimizationsystemPrompt,
  ] = useState("");
  const [postChosenSystemPrompt, setPostChosenSystemPrompt] = useState("");
  const [commentGenerationSystemPrompt, setCommentGenerationSystemPrompt] =
    useState("");

  // 循环次数状态
  const [actionCount, setActionCount] = useState<number>(5);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("user_prompts") || "{}");
      setSearchKeywordOptimizationsystemPrompt(stored["搜索关键词优化"] || "");
      setPostChosenSystemPrompt(stored["帖子选择"] || "");
      setCommentGenerationSystemPrompt(stored["评论生成"] || "");
    } catch (e) {
      console.error("Localstorage read error", e);
    }
  }, []);

  // 随机关键词生成逻辑 (保持不变)
  const init_searchWord = () => {
    const word_1 = [
      "总是",
      "容易",
      "精力",
      "身体",
      "睡",
      "总觉得",
      "白天",
      "脑子",
      "注意力",
      "早上",
      "工作",
      "下午",
      "慢性",
      "炎症",
      "身体",
      "容易",
      "反复",
      "状态",
      "体内",
      "发炎",
      "容易",
      "身体",
      "身体",
      "长期",
      "关节",
      "起床",
      "运动",
      "膝盖",
      "手指",
      "肩颈",
      "关节",
      "走路",
      "上下楼",
      "久坐",
      "身体",
      "循环",
      "手脚",
      "容易",
      "末梢",
      "血液",
      "冬天",
      "久坐",
      "冷",
      "心血管",
      "血脂",
      "体检",
      "甘油三酯",
      "胆固醇",
      "血脂",
      "体检",
      "压力",
      "作息",
      "熬夜",
      "睡眠",
      "睡不踏实",
      "早醒",
      "睡眠",
      "睡不好",
      "焦虑",
      "压力",
      "久坐",
      "久坐",
      "办公室",
      "站起来",
      "走两步",
      "运动",
      "健身",
      "年纪",
      "30岁",
      "40岁",
      "代谢",
      "身体",
      "总觉得",
      "身体",
      "小毛病",
      "饮食",
      "外食",
      "吃得",
      "饮食",
      "吃完",
      "油脂",
      "饮食",
      "皮肤",
      "容易",
      "皮肤",
      "身体",
      "长期",
      "状态",
    ];
    const word_2 = [
      "总是",
      "很",
      "累",
      "容易",
      "疲劳",
      "精力",
      "恢复",
      "慢",
      "身体",
      "恢复",
      "不过来",
      "睡",
      "很久",
      "还是",
      "累",
      "总觉得",
      "没",
      "力",
      "白天",
      "发困",
      "脑子",
      "不",
      "清醒",
      "注意力",
      "不",
      "集中",
      "早上",
      "起不来",
      "工作",
      "一累",
      "就",
      "扛不住",
      "下午",
      "低电量",
      "慢性",
      "炎症",
      "炎症",
      "状态",
      "身体",
      "发炎",
      "容易",
      "发炎",
      "反复",
      "发炎",
      "状态",
      "一直",
      "不",
      "稳定",
      "体内",
      "炎症",
      "发炎",
      "体质",
      "容易",
      "上火",
      "发炎",
      "身体",
      "总是",
      "不",
      "舒服",
      "身体",
      "酸痛",
      "反复",
      "长期",
      "不",
      "适",
      "关节",
      "不适",
      "关节",
      "僵",
      "起床",
      "关节",
      "僵",
      "运动",
      "后",
      "关节",
      "膝盖",
      "不舒服",
      "手指",
      "僵",
      "肩颈",
      "僵硬",
      "关节",
      "卡住",
      "的",
      "感觉",
      "走路",
      "膝盖",
      "疼",
      "上下楼",
      "膝盖",
      "不行",
      "久坐",
      "腰",
      "背",
      "不适",
      "身体",
      "僵",
      "硬",
      "循环",
      "不好",
      "手脚",
      "冷",
      "容易",
      "手脚",
      "冷",
      "末梢",
      "循环",
      "血液",
      "循环",
      "不好",
      "冬天",
      "手脚",
      "冷",
      "久坐",
      "手脚",
      "冷",
      "冷",
      "得",
      "不",
      "行",
      "心血管",
      "健康",
      "血脂",
      "偏高",
      "体检",
      "血脂",
      "甘油三酯",
      "偏高",
      "胆固醇",
      "偏高",
      "血脂",
      "指标",
      "体检",
      "指标",
      "异常",
      "体检",
      "报告",
      "看不懂",
      "体检",
      "出来",
      "有点",
      "吓到",
      "体检",
      "后",
      "焦虑",
      "压力",
      "大",
      "身体",
      "作息",
      "乱",
      "身体",
      "熬夜",
      "身体",
      "状态",
      "睡眠",
      "质量",
      "差",
      "睡不踏实",
      "早醒",
      "睡眠",
      "断断续续",
      "睡不好",
      "还",
      "很",
      "累",
      "焦虑",
      "影响",
      "睡眠",
      "压力",
      "影响",
      "状态",
      "久坐",
      "身体",
      "不适",
      "久坐",
      "腰酸",
      "办公室",
      "久坐",
      "不适",
      "站起来",
      "头晕",
      "走两步",
      "就",
      "累",
      "运动",
      "后",
      "恢复",
      "慢",
      "运动",
      "后",
      "更",
      "累",
      "运动",
      "后",
      "酸痛",
      "很久",
      "训练",
      "后",
      "状态",
      "差",
      "健身",
      "后",
      "疲惫",
      "年纪",
      "上来",
      "身体",
      "30岁",
      "后",
      "身体",
      "变化",
      "40岁",
      "后",
      "状态",
      "代谢",
      "变慢",
      "身体",
      "不如",
      "以前",
      "总觉得",
      "老得快",
      "身体",
      "变得",
      "敏感",
      "小毛病",
      "变多",
      "饮食",
      "油腻",
      "身体",
      "外食",
      "多",
      "身体",
      "吃得",
      "随便",
      "状态",
      "差",
      "饮食",
      "不规律",
      "吃完",
      "更",
      "累",
      "吃完",
      "昏昏沉沉",
      "油脂",
      "摄入",
      "多",
      "饮食",
      "结构",
      "乱",
      "皮肤",
      "状态",
      "反复",
      "容易",
      "长",
      "痘",
      "皮肤",
      "炎症",
      "皮肤",
      "红",
      "红",
      "的",
      "皮肤",
      "状态",
      "不",
      "稳",
      "身体",
      "炎症",
      "皮肤",
      "长期",
      "低能量",
      "状态",
      "一直",
      "拉垮",
      "想",
      "改善",
      "但",
      "不",
      "知道",
      "从哪",
      "开始",
      "想",
      "调整",
      "状态",
    ];
    return `澳洲 ${word_1[Math.floor(Math.random() * word_1.length)]} ${
      word_2[Math.floor(Math.random() * word_2.length)]
    }`;
  };

  const sleep = (ms: number) => {
    return new Promise((resolve) => setTimeout(resolve, ms));
  };

  // 辅助函数：构造图片标签字符串
  const makeImageTag = (base64Str: string) => {
    // 假设后端传回来的是纯 base64，不带前缀，这里加上前缀
    // 如果后端已经带了 data:image... 前缀，请去掉这里的拼接
    const src = base64Str.startsWith("data:image")
      ? base64Str
      : `data:image/png;base64,${base64Str}`;
    return `\n<img src="${src}" />\n`;
  };

  const start = async () => {
    // 1. 初始化状态
    clearAll();
    setIsLoading(true);
    // setScreenshot(null); // 已移除

    let finalResult = "";
    let baseLog = "";
    let streamThinkingContent = "";

    try {
      // ===========================
      // 阶段一：启动应用与进入搜索
      // ===========================
      const log1 = "🚀 正在启动小红书...\n";
      baseLog += log1;
      setThinking(baseLog);

      await fetch("/api/start", { method: "POST" });
      await sleep(5000);

      // 点击搜索图标
      await fetch("/api/adbClick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          x: Position.search_icon.x,
          y: Position.search_icon.y,
        }),
      });

      // ===========================
      // 阶段二：生成并优化搜索关键词
      // ===========================
      const keyword = init_searchWord();
      const log2 = `\n📋 初始关键词: ${keyword}\n🤖 正在优化搜索关键词...\n\n`;
      baseLog += log2;
      setThinking(baseLog);

      const response = await fetch("/api/searchKeywordOptimization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt: searchKeywordOptimizationsystemPrompt,
          userKeyword: keyword,
        }),
      });

      if (!response.body) return;

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunkValue = decoder.decode(value, { stream: true });
        fullText += chunkValue;

        // 流式解析 <think>
        const thinkStartIndex = fullText.indexOf("<think>");
        if (thinkStartIndex !== -1) {
          const thinkEndIndex = fullText.indexOf("</think>");
          let currentThought = "";

          if (thinkEndIndex !== -1) {
            currentThought = fullText.slice(thinkStartIndex + 7, thinkEndIndex);
            const res = fullText.slice(thinkEndIndex + 8);
            setResult(res);
            finalResult = res;
          } else {
            currentThought = fullText.slice(thinkStartIndex + 7);
          }

          streamThinkingContent = currentThought;
          setThinking(baseLog + currentThought);
        } else {
          if (fullText.length > 0 && !fullText.includes("<think>")) {
            if (!fullText.trim().startsWith("<")) {
              setResult(fullText);
              finalResult = fullText;
            }
          }
        }
      }

      if (streamThinkingContent) {
        baseLog += streamThinkingContent + "\n\n";
        setThinking(baseLog);
      }

      if (!finalResult && fullText) {
        finalResult = fullText.replace(/<think>[\s\S]*?<\/think>/, "").trim();
      }

      console.log("最终搜索词:", finalResult);

      // ===========================
      // 阶段三：输入搜索词
      // ===========================
      await sleep(5000);

      await fetch("/api/adbInput", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: finalResult,
        }),
      });

      await sleep(5000);

      // ========================================================
      // 🔥 核心循环：执行 actionCount 次任务
      // ========================================================
      for (let i = 0; i < actionCount; i++) {
        baseLog += `\n\n🔵 [进度]: 正在执行第 ${
          i + 1
        } / ${actionCount} 个任务...\n`;
        setThinking(baseLog);

        await sleep(3000);

        // -----------------------
        // 阶段四：视觉模型选择帖子
        // -----------------------
        const postPosition = await fetch("/api/postChosen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        const postData = await postPosition.json();

        // 1. 判断 API 是否成功
        if (!postData.success || !postData.data) {
          baseLog += `\n❌ [帖子选择失败]: ${postData.error || "未知错误"}\n`;
          setThinking(baseLog);

          baseLog += `⚠️ 视觉识别服务异常，尝试下滑刷新...\n`;
          await fetch("/api/adbScroll", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ distance: 800, direction: "down" }),
          });
          await sleep(2000);
          continue;
        }

        // 2. ✅ [图片更新] 直接拼接到 baseLog 中
        if (postData.data.image_base64) {
          // setScreenshot(postData.data.image_base64); // 旧方式
          baseLog += `\n📸 [视觉捕捉]: 列表页截图如下:\n`;
          baseLog += makeImageTag(postData.data.image_base64);
        }

        // 3. 记录坐标信息
        baseLog += `\n🎯 [目标定位]: ${JSON.stringify(
          postData.data.click_target
        )}\n`;
        setThinking(baseLog);

        await sleep(2000);

        // 4. 执行点击
        if (postData.data.click_target) {
          await fetch("/api/adbClick", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              x: postData.data.click_target.x,
              y: postData.data.click_target.y,
            }),
          });
        } else {
          baseLog += `⚠️ 未识别到有效点击目标，下滑继续寻找...\n`;
          setThinking(baseLog);
          await fetch("/api/adbScroll", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ distance: 800, direction: "down" }),
          });
          await sleep(2000);
          continue;
        }

        await sleep(5000); // 等待进入详情页

        // -----------------------
        // 阶段五：进入详情页分析内容
        // -----------------------
        const postAnalyze = await fetch("/api/postDes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        const analyzeData = await postAnalyze.json();
        const d = analyzeData.data || {};

        baseLog += `\n📄 [内容分析]:\n
          is_health_supplement: ${d.is_health_supplement || "无"}\n
          visual_content: ${d.visual_content || "无"}\n
          text_summary: ${d.text_summary || "无"}\n
          key_phrases: ${d.key_phrases || "无"}\n
          sentiment: ${d.sentiment || "无"}\n
          brand_product: ${d.brand_product || "无"}\n
        `;
        setThinking(baseLog);

        // -----------------------
        // 阶段六：生成评论 (流式处理 + 截图更新)
        // -----------------------
        baseLog += `\n🤖 正在检索知识库并思考评论...\n`;
        setThinking(baseLog);

        const commentResponse = await fetch("/api/commentGen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemPrompt: commentGenerationSystemPrompt,
            summary: analyzeData.data,
          }),
        });

        if (!commentResponse.body) {
          baseLog += `\n❌ 评论生成接口未返回数据流\n`;
          setThinking(baseLog);
          continue;
        }

        const commentReader = commentResponse.body.getReader();
        const commentDecoder = new TextDecoder();
        let rawStreamText = "";
        let finalJsonData = null;

        while (true) {
          const { value, done } = await commentReader.read();
          if (done) break;

          const chunk = commentDecoder.decode(value, { stream: true });
          rawStreamText += chunk;

          if (rawStreamText.includes("|||JSON_DATA|||")) {
            const parts = rawStreamText.split("|||JSON_DATA|||");
            const thinkingText = parts[0];

            try {
              if (parts[1] && parts[1].trim().endsWith("}")) {
                finalJsonData = JSON.parse(parts[1]);
              }
            } catch (e) {
              console.warn("Stream JSON parse warning", e);
            }

            setThinking(baseLog + thinkingText);
          } else {
            setThinking(baseLog + rawStreamText);
          }
        }

        // --- 流结束后处理数据 ---
        if (!finalJsonData && rawStreamText.includes("|||JSON_DATA|||")) {
          const parts = rawStreamText.split("|||JSON_DATA|||");
          try {
            finalJsonData = JSON.parse(parts[1]);
          } catch (e) {}
        }

        if (finalJsonData) {
          const { comment, screenshot_base64 } = finalJsonData;

          // 将思考过程部分固定进日志
          const visibleThinking = rawStreamText.split("|||JSON_DATA|||")[0];
          baseLog += visibleThinking;

          // ✅ [图片更新] 接收详情页截图并拼接到日志
          if (screenshot_base64) {
            baseLog += `\n📸 [视觉捕捉]: 详情页截图已更新\n`;
            baseLog += makeImageTag(screenshot_base64);
          }

          baseLog += `\n💬 [最终评论]: ${comment}\n`;

          await sleep(3000);

          await fetch("/api/adbClick", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              x: Position.comment_input.x,
              y: Position.comment_input.y,
            }),
          });

          await sleep(3000);

          await fetch("/api/adbInput", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: comment,
            }),
          });
        } else {
          baseLog += "\n⚠️ 未能获取到结构化评论数据\n";
        }

        setThinking(baseLog);
        await sleep(3000);

        // -----------------------
        // 阶段七：收尾（返回 + 下滑）
        // -----------------------
        await fetch("/api/adbClick", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            x: Position.back_icon.x,
            y: Position.back_icon.y,
          }),
        });
        await sleep(3000);

        await fetch("/api/adbScroll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ distance: 1000, direction: "down" }),
        });

        baseLog += `✅ 第 ${i + 1} 个任务完成。\n`;
        setThinking(baseLog);

        await sleep(4000);
      }

      baseLog += `\n🎉 所有任务全部执行完毕！\n`;
      setThinking(baseLog);
    } catch (e) {
      console.error(e);
      baseLog += `\n❌ 执行过程中发生严重错误: ${e}\n`;
      setThinking(baseLog);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`w-full h-12 flex justify-center items-center border-2 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors ${
        isLoading ? "opacity-50 pointer-events-none" : ""
      }`}
    >
      <Input
        className="w-16 mr-2 text-center"
        value={actionCount}
        type="number"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setActionCount(Number(e.target.value))}
      />
      <MdNotStarted size={40} onClick={start} />
    </div>
  );
};

export default ActionBar;
