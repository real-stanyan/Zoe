// app/page.tsx
import ActionBar from "../components/ActionBar";
import Prompts from "../components/Prompts";
import Thinking from "../components/Thinking";

export default function Home() {
  return (
    // 1. h-screen w-screen 占满视口
    // 2. overflow-hidden 防止页面整体出现滚动条
    <main className="flex w-screen h-screen flex-col items-center p-2 gap-2 bg-white overflow-hidden">
      {/* 上半部分区域 */}
      {/* flex-1: 自动占据剩余高度 */}
      {/* min-h-0: 关键！允许 Flex 子项内部滚动 */}
      <div className="flex flex-1 gap-2 w-full min-h-0">
        {/* 左侧 Thinking */}
        <div className="flex-1 h-full">
          <Thinking />
        </div>

        {/* 右侧 Prompts */}
        <div className="flex-1 h-full">
          <Prompts />
        </div>
      </div>

      {/* 底部 ActionBar */}
      {/* shrink-0: 防止被挤压 */}
      <div className="w-full shrink-0">
        <ActionBar />
      </div>
    </main>
  );
}
