---
name: Japlan 2013
colors:
  text: '#232830'
  gray-ground: '#eff1f4'
  paper: '#ffffff'
  pale-blue: '#f0f4fc'
  ruler: '#aab6cb'
  navy-link: '#04358d'
  selected-blue: '#1b478b'
  portal-red: '#9b1424'
  note-amber: '#fff6d8'
  night-ground: '#172332'
  night-text: '#e8edf6'
typography:
  display:
    fontFamily: 'Arial, Tahoma, MS PGothic, MS UI Gothic, sans-serif'
    fontSize: 'clamp(1.28rem,3vw,1.72rem)'
    fontWeight: 700
    lineHeight: 1.16
  body:
    fontFamily: 'Arial, Tahoma, MS PGothic, MS UI Gothic, sans-serif'
    fontSize: '1rem'
    lineHeight: 1.55
rounded:
  control: '2px'
  panel: '0px'
spacing:
  module-gap: '11px'
  page-inset: '9px'
components:
  link-primary:
    backgroundColor: '{colors.selected-blue}'
    textColor: '{colors.paper}'
    rounded: '{rounded.control}'
---

# Design system: Japlan 2013

## Overview

A Hebrew trip itinerary in the style of a real Japanese web portal from 2013, with the page structure and typography deliberately of the time. The modern layer is functional rather than visual: keyboard controls, touch targets, RTL text handling, offline operation, and native dialogs.

Period references: the [June 2013 Yahoo! JAPAN layout](https://internet.watch.impress.co.jp/docs/news/603755.html) informed the narrow three-column desktop organization, short brand masthead, stacked trays, and blue navigation text. The [January 2013 Rakuten Travel homepage](https://web.archive.org/web/20130115030206/http://travel.rakuten.co.jp/) informed the app's small square tabs, thin outlines, compact link-and-image layout, and Fuji image used as a small travel banner rather than a hero. No historical site imagery or logo was copied.

## Colors

Near-white panels and quiet slate rules separate modules. Dusty rose marks the day board, slate-indigo marks numbered stops, and sage square pins and option cards mark optional food and coffee. Gray-green fields are filters; soft blue beveled buttons are actions. A purple ring marks the visitor's one-time location. Dark mode keeps these roles with lighter accents on tinted dark surfaces. Dates, numbering, labels, and pin shapes back up the colors.

## Typography

Use the system font stack: Arial/Tahoma for Hebrew and Latin with Japanese system faces where installed. Favor bold title-bar labels, natural letter spacing, and real links over oversized visual flourishes. Keep mixed Hebrew, Japanese, Latin and numbers isolated where appropriate.

## Layout

A centered desktop portal with an equal-width itinerary board and map. Day and place boards use three columns of square tiles and scroll independently. On phones, the two equal-height work panes stack with the map above the board; cards-only and map-only modes are available. Detailed logistics, weather and clips sit below the work panes.

## Elevation & Depth

Do not float cards above the page. Use one-pixel rules with a light bevel on controls and tabs. Keep glass, bubbles and landscape color inside the small Fuji banner.

## Shapes

Square off panels and section bars. Use 2px corners for bevelled buttons and a circle for map pins. Keep 44px controls on touch screens.

## Components

Use section-bar titles, blue date and region rows, native dialogs, compact weather cells, the date picker, stop rows and square disclosure modules. Use information density, rules, and restrained color to distinguish groups.

## Do's and Don'ts

Keep the fixed-column travel portal silhouette on desktop and a fast, readable layout at phone widths. Do not date the behavior: retain modern keyboard focus, mobile touch targets and zoom, source/date distinctions for weather, and explicit offline limitations.
