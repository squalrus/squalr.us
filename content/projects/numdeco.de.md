---
title: "Num Decode"
slug: numdeco.de
date: 2026-12-27T00:00:00+00:00
tags:
  - gamedev
  - website
description: "A browser game about reading German-style numbers. You see oneandthirty, you type 31, and it gets much worse from there."
status: active
image: /img/projects/numdeco.de/featured.png
gallery:
  - src: /img/projects/numdeco.de/1-play.png
    caption: "Mid-game: the number in words, the speed bonus running out, and the digits so far"
  - src: /img/projects/numdeco.de/2-result.png
    caption: "The result: score, grade, and how each number went"
tech: [TypeScript, React, Vite, Cloudflare Workers, Netlify]
repo: https://github.com/squalrus/numdeco.de
demo: https://numdeco.de
relatedProjects: [games.squalr.us]
---

[Num Decode](https://numdeco.de) shows you a number spelled out in words, and you type the digits as fast as you can. The catch is that the words follow German rules: no spaces under a million, and the ones come before the tens. So 31 is `oneandthirty`, and 1,203,093 is `one million twohundredthreethousandthreeandninety`. You don't need to know any German to play, because the default is English words in German order. If you want the real thing, there's a full German version at [numdeco.de/de/](https://numdeco.de/de/).

There's no fixing a typo, either. Backspace wipes the whole entry. Fast answers and streaks score more, and games without a clock end with a grade from S+ to F.

There's a **daily deck** of ten numbers that's the same for everyone, plus three modes to play any time: **Practice** (ten numbers, no time limit), **Time Attack** (90 seconds), and **Endless** (right answers buy you more time, wrong ones cost you). You can also build your own deck and share it with a link. Finished games earn coins for themes and sounds, and you can't buy coins with real money.

You can play with friends too, with no accounts. One person creates a lobby and shares a four-character code. Then you either **race** through the same deck or **duel**, where the first right answer wins the point and a wrong one knocks you out of that round.

## Under the hood

It's a React and TypeScript app built with Vite and hosted on Netlify. Playing alone runs entirely in the browser, and your scores stay there. Lobbies, likes, and popular decks run on Cloudflare Workers and Durable Objects.

Duels were the tricky part to make fair. The server makes up each number when its round starts, so nobody can look ahead, not even the host. It also measures everyone's connection delay and allows for it, so the fastest reader wins instead of the fastest Wi-Fi.

## Why

I saw a game called _Zahlen schreiben_ ("writing numbers") on the German TV show _Schlag den Star_ and wanted to play it myself.

I was also baffled by how complex German numbers are. Everything's one long word, and the last two digits are swapped, so you can't just type what you read from left to right. That's a strange way to write a number, but it makes a great game.
