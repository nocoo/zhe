import { ThemeToggle } from "@nocoo/basalt";
import { ProjectLinks } from "@nocoo/basalt/components/app-header";
import { EnvironmentControl } from "@/components/environment-control";

export function TopRightControls() {
  return (
    <>
      <EnvironmentControl />
      <ProjectLinks
        github="nocoo/zhe"
        hexly="zhe"
        name="Zhe"
        githubLabel="GitHub"
        hexlyLabel="Zhe on hexly.ai"
        newTabLabel=""
      />
      <ThemeToggle
        aria-label="切换主题"
        labels={{
          light: "切换为浅色主题",
          dark: "切换为深色主题",
          system: "跟随系统主题",
        }}
      />
    </>
  );
}
