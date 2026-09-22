---
title: Loftify
description: LOFTER 第三方客户端的个人 fork。Flutter + Material 3 Expressive，重做了一轮 UI、性能改造和一批 bug 修复。只读功能齐全，创作功能没做。
date: 2026-09-18
updated: 2026-09-22
status: active
progress: 70
tags: ['客户端', 'LOFTER', 'Flutter']
stack: ['Flutter', 'Dart', 'Material 3 Expressive']
works:
  - M3E 整轮视觉改造：种子配色、色调表面、语义色与动效 token，排版自定
  - 底部导航栏默认是浮在内容上的胶囊，下滑收成右下角圆形按钮，上滑或点击还原
  - 选中的目的地展开成带标签的活动指示器，徽章数字封顶 99+
  - 每个动画表层都有 reduced-motion、高对比度、降低透明度三套降级
  - provider 通知只重建作用域内的 MaterialApp，切 tab / 推页面 / 换 token 不再牵动全应用
  - ThemeData 按主题实例记忆化构造
  - Lottie 合成按资源共享、后台 isolate 解析，点赞和庆祝两个重动画启动时预热
  - 磨砂导航栏隐藏时不再套 Opacity 触发 saveLayer，淡入淡出路由各自隔离重绘边界
  - Feed 图片按布局尺寸解码，走带边界的解码管线
  - '无 source url 的帖子不再抛 FormatException: Invalid empty scheme，内容属性与 CSS 里 scheme-less 的 url 一起处理了'
  - 登录验证码被裁切看不清的问题修了
  - 上游的只读功能都在：推荐流、屏蔽、订阅、搜索、原图、收藏与足迹、个人主页、手势密码
blocked:
  - 创作侧整块没做：发帖、收藏管理、粮单管理、合集管理都空着
  - 已知 bug：华为设备从 2.4 起白屏
  - 标签页内容会重复；网格布局选项没做
  - 这是不打算合回去的个人 fork，UI 改得越深，跟上游同步越费劲
links:
  - label: GitHub
    href: https://github.com/Yar1991-Translation/Loftify
  - label: Upstream
    href: https://github.com/Robert-Stackflow/Loftify
---

## 这是什么

Loftify 是 Flutter 写的 LOFTER 第三方客户端。这一份是个人 fork，跟着上游，然后在上面叠自己的 Material 3 Expressive 改造、性能工作和 bug 修复。不打算合回去。

上游已经把浏览侧做完整了：推荐、订阅、搜索、收藏、足迹、个人主页、手势密码。这个 fork 动的不是功能面，是这些东西跑起来的样子和成本。

## UI 这边

整轮 M3E 视觉重做：种子配色、色调表面、语义色 token、动效 token，排版走 "Quiet Content Atelier" 方向。

最显眼的是底部导航。它默认是浮在内容上的胶囊，往下滚会收成右下角的一个圆形按钮，上滑或点它就展开回来。选中的目的地展开成带标签的活动指示器。这些动画表层都带三套降级：reduced-motion、高对比度、降低透明度。

## 性能这边

改的是重建和解析两件事。

- provider 通知只重建作用域内的 MaterialApp，切 tab、推页面、换 token 都不再牵动全应用
- ThemeData 按主题实例记忆化构造
- Lottie 合成按资源共享，放后台 isolate 解析，点赞和庆祝这两个重动画在启动时预热
- 磨砂导航栏隐藏时不再套 Opacity 触发 saveLayer，淡入淡出的路由页面各自隔离重绘边界
- Feed 图片按布局尺寸解码，走一条带边界的解码管线

## 顺手修掉的

- 没有 source url 的帖子会抛 `FormatException: Invalid empty scheme`，连带内容属性和 CSS 里 `://x`、`//x` 这类无 scheme 的 url 一起修了
- 登录验证码被裁掉一半，看不清

## 没做与已知问题

创作侧整块没动：发帖、收藏管理、粮单管理、合集管理都还空着。

已知 bug 也挂在 README 上：华为设备从 2.4 起白屏，标签页内容会重复出现，网格布局选项没做。

## 构建

Flutter stable（Dart 3.6+）。`flutter build apk --release` 出 Android 包，桌面走 windows / linux / macOS 的常规目标。

MIT，和上游一样。LOFTER 是网易的产品，这个 app 是非官方客户端，与网易无关。