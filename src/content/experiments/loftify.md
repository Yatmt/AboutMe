---
title: Loftify
description: LOFTER 第三方客户端，我的个人 fork。Flutter 写的。我改了 UI 和性能，修了一批 bug。看的部分都能用，发东西的部分没做。
date: 2026-09-18
updated: 2026-09-22
status: active
progress: 70
tags: ['客户端', 'LOFTER', 'Flutter']
stack: ['Flutter', 'Dart', 'Material 3 Expressive']
works:
  - UI 按 Material 3 Expressive 重做：种子配色、色调表面、语义色 token、动效 token，字体排版也换了
  - 底部导航栏浮在内容上。往下滚，它缩成右下角的圆形按钮。往上滚或者点一下，又展开
  - 选中的栏目展开后显示文字标签。徽章数字最多显示 99+
  - 所有动画都做了三种降级：减少动态效果、高对比度、降低透明度
  - provider 通知只重建 MaterialApp 的作用域，切 tab、开页面、换 token 不会重建整个应用
  - ThemeData 只在主题变化时重新构造
  - Lottie 动画按资源共享，解析放在后台 isolate，点赞和庆祝两个大动画启动时先加载好
  - 磨砂导航栏隐藏时不再用 Opacity，也就不会触发 saveLayer。淡入淡出的页面各自隔离重绘
  - Feed 图片按显示尺寸解码，解码管线有数量上限
  - '没有 source url 的帖子不再抛 FormatException: Invalid empty scheme。内容属性和 CSS 里没有协议头的 url 也一起修了'
  - 登录验证码原来被裁掉一半，看不清，现在修好了
  - 上游的功能都在：推荐流、屏蔽、订阅、搜索、原图、收藏、足迹、个人主页、手势密码
blocked:
  - 发东西的部分没做：发帖、管理收藏、管理粮单、管理合集
  - 华为设备从 2.4 开始白屏，还没修
  - 标签页会出现重复内容。网格布局的选项也没做
  - 这是我自己的 fork，不打算合回去。UI 改得越多，以后跟上游同步越麻烦
links:
  - label: GitHub
    href: https://github.com/Yar1991-Translation/Loftify
  - label: Upstream
    href: https://github.com/Robert-Stackflow/Loftify
---

## 这是什么

Loftify 是个 LOFTER 第三方客户端，Flutter 写的。我这份是个人 fork。跟着上游更新，然后在上面改 UI、改性能、修 bug。不打算合回去。

上游把看的部分都做好了：推荐、订阅、搜索、收藏、足迹、个人主页、手势密码。我不加新功能，只改这些功能的样子和速度。

## UI

UI 按 Material 3 Expressive 重做了一遍。种子配色、色调表面、语义色、动效都有对应的 token，字体排版也换了。

底部导航栏最明显。它浮在内容上面。往下滚，它缩成右下角一个圆按钮。往上滚或者点一下，它就展开。选中的栏目展开后带文字标签。所有动画都有三种降级：减少动态效果、高对比度、降低透明度。

## 性能

主要改了两件事：重建和解析。

- provider 通知只重建 MaterialApp 的作用域。切 tab、开页面、换 token，都不会重建整个应用
- ThemeData 只在主题变化时重新构造
- Lottie 动画按资源共享，解析放后台 isolate。点赞和庆祝这两个大动画启动时先加载
- 磨砂导航栏隐藏时不再用 Opacity，也就不会触发 saveLayer。淡入淡出的页面各自隔离重绘
- Feed 图片按显示尺寸解码，解码管线有数量上限

## 顺手修掉的

- 没有 source url 的帖子会抛 `FormatException: Invalid empty scheme`。现在不抛了，内容属性和 CSS 里没有协议头的 url 也一起修了
- 登录验证码被裁掉一半，看不清。现在完整显示

## 没做和已知问题

发东西的部分一点没做：发帖、管理收藏、管理粮单、管理合集。

README 里记了三个已知问题：华为设备从 2.4 起白屏，标签页内容重复，网格布局的选项没做。

## 构建

Flutter stable，Dart 3.6 以上。`flutter build apk --release` 出安卓包。桌面走 windows、linux、macos 的常规目标。

MIT，跟上游一样。LOFTER 是网易的。这是非官方客户端，跟网易没关系。