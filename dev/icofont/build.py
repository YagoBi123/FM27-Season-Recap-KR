#!/usr/bin/env python3
# ico-font-v1: one small colour font that draws the emoji of the rooms as line icons.
#   python3 dev/icofont/build.py            writes the @font-face into both v6-bsv.css
#   python3 dev/icofont/build.py --check    fails when a sheet is out of date
#   needs: pip install fonttools brotli skia-python
# Each icon = (accent colour, accent shape or '', line paths, emoji it stands for).
# The line follows the text colour, the accent is a small coloured shape under it.
import base64, io, os, re, sys
import skia
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.basePen import BasePen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.svgLib.path import parse_path

GOLD, GREEN, RED, BLUE = 0, 1, 2, 3
PALETTE = ['#f2b134', '#22c55e', '#ef4444', '#5aa9e6']
C = lambda x, y, r: f'M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0z'

ICONS = {
    'swap':   (GOLD, 'M16 3l5 4-5 4zM8 13l-5 4 5 4z', 'M3.500 11V9a2 2 0 0 1 2-2H20M17 3.500L20.500 7 17 10.500M20.500 13v2a2 2 0 0 1-2 2H4M7 13.500L3.500 17 7 20.500', '🔁🔄'),
    'ball':   (GOLD, 'M12 7.800l4.200 3-1.600 5H9.400l-1.600-5z', C(12, 12, 9) + 'M12 7.800l4.200 3-1.600 5H9.400l-1.600-5zM12 7.800V3.300M16.200 10.800l4.200-1.500M14.600 15.800l2.600 3.500M9.400 15.800l-2.600 3.500M7.800 10.800L3.600 9.300', '⚽'),
    'sprout': (GREEN, 'M12 13c0-4 3-7 8.500-7 0 4.500-3 7-8.500 7zM12 10.500C12 7 9 4 3.500 4c0 4 3 6.500 8.500 6.500z', 'M12 21v-8c0-4 3-7 8.500-7 0 4.500-3 7-8.500 7M12 13v-2.500C12 7 9 4 3.500 4c0 4 3 6.500 8.500 6.500M8 21h8', '🌱🌿🐣'),
    'boot':   (GOLD, 'M3 14h18.500v3H3z', 'M3 6v11h18.500v-2c0-2-1.500-3-4-3.500L13 10l-2.500-4-3 1.500zM12.800 13l1.500-2.500M9.500 11.500L12 9.500M5 17v2.500M10 17v2.500M15 17v2.500M20 17v2.500', '👟'),
    'camera': (GOLD, C(12, 13, 4), 'M3 8.500a2 2 0 0 1 2-2h2.500L9 4h6l1.500 2.500H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' + C(12, 13, 4), '📷📸'),
    'cup':    (GOLD, 'M7 3.500h10V10a5 5 0 0 1-10 0z', 'M7 3.500h10V10a5 5 0 0 1-10 0zM7 5.500H3.500V7A4 4 0 0 0 7 11M17 5.500h3.500V7A4 4 0 0 1 17 11M12 15v4M8 20.500h8', '🏆'),
    'medal':  (GOLD, C(12, 15, 5.5), C(12, 15, 5.5) + 'M8.500 10.500L5 3.500h5l2 4 2-4h5l-3.500 7M12 13v4', '🏅🎖'),
    'crown':  (GOLD, 'M4 17L3 7l5 4 4-6.500 4 6.500 5-4-1 10z', 'M4 17L3 7l5 4 4-6.500 4 6.500 5-4-1 10zM5 20.500h14', '👑'),
    'bolt':   (GOLD, 'M13.500 2.500L4.500 14H11l-1 7.500L19.500 10H13z', 'M13.500 2.500L4.500 14H11l-1 7.500L19.500 10H13z', '⚡'),
    'rocket': (GOLD, C(13.8, 10.2, 2.2), 'M9 15l-3.500-1.500C8 7 13 3 20.500 3.500 21 11 17 16 10.500 18.500zM8 9.500L4.500 10 3 13l3 .500M14.500 16l-.500 3.500L11 21l-.500-3M5.500 17.500L3 21l3.500-2.500' + C(14.5, 9.5, 2), '🚀'),
    'pin':    (GOLD, 'M8.500 3.500h7l-1 7 3.500 4H6l3.500-4z', 'M8.500 3.500h7l-1 7 3.500 4H6l3.500-4zM12 14.500V21', '📌'),
    'star':   (GOLD, 'M12 3l2.800 5.800 6.200.900-4.500 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L3 9.700l6.200-.900z', 'M12 3l2.800 5.800 6.200.900-4.500 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L3 9.700l6.200-.900z', '⭐🌟💫'),
    'gem':    (BLUE, 'M7 4h10l4 5.500L12 20.500 3 9.500z', 'M7 4h10l4 5.500L12 20.500 3 9.500zM3 9.500h18M9 9.500L12 20l3-10.500', '💎'),
    'shield': (GOLD, 'M12 3v18c5-2 8-5.500 8-10V6z', 'M12 3l8 3v5c0 4.500-3 8-8 10-5-2-8-5.500-8-10V6z', '🛡'),
    'buoy':   (RED, 'M12 3a9 9 0 0 1 9 9h-5a4 4 0 0 0-4-4zM12 21a9 9 0 0 1-9-9h5a4 4 0 0 0 4 4z', C(12, 12, 9) + C(12, 12, 4), '🛟'),
    'search': (GOLD, C(10.5, 10.5, 6.5), C(10.5, 10.5, 6.5) + 'M15.500 15.500L21 21', '🔎🔍🔭'),
    'eye':    (GOLD, C(12, 12, 3), 'M2 12c2.500-4.500 6-6.500 10-6.500s7.500 2 10 6.500c-2.500 4.500-6 6.500-10 6.500S4.500 16.500 2 12z' + C(12, 12, 3), '👀👁'),
    'swords': (GOLD, 'M3 17.500L6.500 21l3-3L6 14.500zM21 17.500L17.500 21l-3-3 3.500-3.500z', 'M4 3.500h3.500L18 16M20 3.500h-3.500L6 16M4 3.500V7l5 5.500M20 3.500V7l-5 5.500M5 14l5 5M19 14l-5 5M7 17l-3.500 3.500M17 17l3.500 3.500', '⚔🤜🆚'),
    'flame':  (RED, 'M12 21c-2.500 0-4-1.700-4-3.800 0-2 1.500-3.200 3.500-5.700 2.500 2 4.500 3.500 4.500 5.700 0 2.100-1.500 3.800-4 3.800z', 'M12 21.500c-4.500 0-7-3-7-6.700C5 11 8.500 9 9 3c3 1 5 3.500 5 7 1-.500 1.700-1.500 2-3 2 2 3 4.500 3 7.500 0 4-2.500 7-7 7z', '🔥'),
    'glove':  (GOLD, 'M7 17h10v4H7z', 'M7 21v-5l-3-4.500c-.800-1.500 1-2.800 2.200-1.500L8 12V5.500c0-1.700 2.500-1.700 2.500 0V10 4c0-1.700 2.700-1.700 2.700 0v6-5c0-1.700 2.600-1.700 2.600 0v6-3.500c0-1.600 2.400-1.600 2.400 0V14L17 17v4zM7 17h10', '🧤'),
    'down':   (GOLD, 'M4 16h16v4.500H4z', 'M12 3v11M7.500 10l4.500 4.500 4.500-4.500M4 16v2.500a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V16', '⬇'),
    'save':   (GOLD, 'M7.500 13.500h9v7h-9z', 'M3.500 5.500a2 2 0 0 1 2-2H16l4.500 4.500v10.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM7.500 20.500v-7h9v7M8 3.500V8h6.500V3.500', '💾'),
    'print':  (GOLD, 'M7 14h10v7H7z', 'M7 8V3.500h10V8M7 17H3.500V8h17v9H17M7 14h10v7H7z', '🖨'),
    'list':   (GOLD, 'M9 2.500h6V6H9z', 'M9 4.500H5V21h14V4.500h-4M9 2.500h6V6H9zM8.500 11h7M8.500 15.500h7', '📋'),
    'bars':   (GOLD, 'M10 4h4v16h-4z', 'M4 20.500h16M4.500 11h3v9.500h-3zM10.500 4h3v16.500h-3zM16.500 8h3v12.500h-3z', '📊🧮'),
    'trend':  (GOLD, 'M3.500 17l6-6 4 4L20 8v12.500H3.500z', 'M3.500 3.500v17h17M7 15l4-4.500 3.500 3L20 7M15.500 7H20v4.500', '📈'),
    'bulb':   (GOLD, 'M12 3a6.500 6.500 0 0 1 4 11.600V17H8v-2.400A6.500 6.500 0 0 1 12 3z', 'M8 17v-2.400a6.500 6.500 0 1 1 8 0V17zM9.500 20.800h5', '💡'),
    'help':   (GOLD, C(12, 12, 9), C(12, 12, 9) + 'M9.300 9.500a2.700 2.700 0 1 1 4.200 2.200c-1 .700-1.500 1.200-1.500 2.300M12 17v.200', '❓'),
    'clock':  (GOLD, 'M12 12V5.500a7.500 7.500 0 0 1 7.500 7.500H12z', C(12, 13, 8) + 'M12 8.500V13l3 2M5 2.800L2.500 5.300M19 2.800l2.500 2.500', '⏰'),
    'watch':  (GOLD, 'M12 13.500V6.500a7 7 0 0 1 7 7H12z', C(12, 13.5, 7.5) + 'M12 9.500v4M9.500 2.500h5M12 2.500V6M18 6.500l1.500-1.500', '⏱⏲'),
    'chat':   (GOLD, 'M7 8.500h10v2H7zM7 12.500h6v2H7z', 'M3.500 6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11l-5 4v-4h-.500a2 2 0 0 1-2-2zM8 9.500h8M8 13h5', '💬'),
    'vote':   (GOLD, 'M4 12h16v8.500H4z', 'M4 12h16v8.500H4zM7 12V3.500h10V12M9.800 7.500l1.700 1.700L14.700 6M9.500 16h5', '🗳'),
    'mic':    (GOLD, 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z', 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7', '🎙'),
    'horn':   (GOLD, 'M4 9.500h4v6H4z', 'M4 9.500h4.500L18 4.500v16l-9.500-5H4zM8.500 9.500v6M7 15.500l1.500 5h3l-1.500-4M21 10.500v4', '📣'),
    'cal':    (GOLD, 'M3.500 5.500h17V10h-17z', 'M3.500 5.500h17v15h-17zM3.500 10h17M8 3v4.500M16 3v4.500M8 14h2M14 14h2M8 17.200h2', '📅📆'),
    'siren':  (RED, 'M6 17v-4.500a6 6 0 0 1 12 0V17z', 'M6 17v-4.500a6 6 0 0 1 12 0V17M4 17h16v3.500H4zM12 3V1.800M4.500 6L3.300 5M19.500 6l1.200-1', '🚨'),
    'warn':   (GOLD, 'M12 3.500L21.500 20.500h-19z', 'M12 3.500L21.500 20.500h-19zM12 10v4.500M12 17.500v.200', '⚠'),
    'pen':    (GOLD, 'M14 6.500l3.500 3.500 3-3L17 3.500z', 'M4 20.500l1-4.500L17 3.500 20.500 7 8.500 19.500zM14 6.500l3.500 3.500', '✏✍'),
    'note':   (GOLD, 'M12.500 14.500l6.500-7 2.500 2.500-6.500 7-3 .500z', 'M17 4H4.500v16.500h14V16M8 8.500h6M8 12.500h3.500M12.500 14.500l6.500-7 2.500 2.500-6.500 7-3 .500z', '📝'),
    'gear':   (GOLD, C(12, 12, 3), C(12, 12, 3) + C(12, 12, 6.5) + 'M12 5.500v-3M12 21.500v-3M5.500 12h-3M21.500 12h-3M7.400 7.400L5.300 5.300M18.700 18.700l-2.100-2.100M7.400 16.600l-2.100 2.100M18.700 5.300l-2.100 2.100', '⚙'),
    'check':  (GREEN, C(12, 12, 9), C(12, 12, 9) + 'M7.800 12.300l3 3 5.500-6', '✅'),
    'plane':  (GOLD, 'M21 3L10.500 13.500 14 21z', 'M21 3L3 10l7.500 3.500L14 21zM21 3L10.500 13.500', '✈'),
    'door':   (GOLD, 'M5 3.500h9v17H5z', 'M14 7V3.500H5v17h9V17M10 12h11M17.500 8.500L21 12l-3.500 3.500', '🚪'),
    'bot':    (GOLD, C(8.8, 13, 1.7) + C(15.2, 13, 1.7), 'M4 8h16v11.500H4zM12 8V4.500M12 3.200v.300M9 12.500v1.500M15 12.500v1.500M9.500 16.800h5M1.800 12v3.500M22.200 12v3.500', '🤖'),
    'cap':    (GOLD, 'M4 15a8 8 0 0 1 16 0z', 'M4 15a8 8 0 0 1 16 0zM4 15v2.500h18c0-1.500-1-2.500-2.500-2.500M12 7V5.500', '🧢'),
    'scale':  (GOLD, 'M2.500 14h7a3.500 3.500 0 0 1-7 0zM14.500 14h7a3.500 3.500 0 0 1-7 0z', 'M12 3v17.500M7.500 20.500h9M6 6h12M6 6l-3.500 8h7zM18 6l-3.500 8h7zM2.500 14a3.500 3.500 0 0 0 7 0M14.500 14a3.500 3.500 0 0 0 7 0', '⚖'),
    'shake':  (GOLD, 'M2 7l4-2 3.500 1.500L7 14l-1.500 1.500L2 14z', 'M2 6.500l4-1.500 6 2 6-2 4 1.500M2 15l3.500.500 5 4.500c1 .700 2 .700 3 0l5-4.500L22 15M12 7l-3.500 4c1.500 1.500 3.500 1.200 5-.500l5 5M11 16l2 2M13.500 13.800l2.300 2.300', '🤝'),
    'paper':  (GOLD, 'M6.500 7.500h5v4.500h-5z', 'M3.500 4h14v14.500a2 2 0 0 0 2 2h-14a2 2 0 0 1-2-2zM17.500 8.500h3.500v10a2 2 0 0 1-1.500 2M6.500 7.500h5V12h-5zM14 8h.500M14 12h.500M6.500 16h8', '📰🗞'),
    'cash':   (GREEN, C(12, 12, 3), 'M2.500 6h19v12h-19z' + C(12, 12, 3) + 'M6 12h.200M18 12h.200', '💷💰'),
    'bill':   (GOLD, 'M8 7h8v3H8z', 'M5 3v18l2.300-1.500L9.700 21l2.300-1.500 2.300 1.500 2.400-1.500L19 21V3zM8.500 8h7M8.500 12h7M8.500 16h4', '🧾'),
    'aid':    (GOLD, 'M9 8.500L15.500 15 12 18.500 5.500 12z', 'M4.500 13L13 4.500a4.600 4.600 0 0 1 6.500 6.500L11 19.500A4.600 4.600 0 0 1 4.500 13zM8.800 8.800l6.400 6.400M12 10.500v.100M12 13.500v.100M10.500 12h.100M13.500 12h.100', '🩹'),
    'sun':    (GOLD, C(12, 12, 4), C(12, 12, 4) + 'M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', '☀'),
    'rain':   (BLUE, 'M7 17h2l-1.500 4h-2zM11.500 17h2L12 21h-2zM16 17h2l-1.500 4h-2z', 'M7 15.500a4.500 4.500 0 0 1 0-9 6 6 0 0 1 11.300 1.700A3.700 3.700 0 0 1 17.500 15.500zM8 18l-1 3M12.500 18l-1 3M17 18l-1 3', '🌧'),
    'cloud':  (GOLD, C(8, 8, 4.5), 'M8 20a4 4 0 0 1-.300-8 5.500 5.500 0 0 1 10.500 1 3.500 3.500 0 0 1-.700 7zM8 2v1.500M2 8h1.500M3.700 3.700l1.100 1.100M4.800 10.500A4 4 0 0 1 11.500 6.300', '⛅'),
    'cards':  (GOLD, 'M4 6h10v15H4z', 'M4 6h10v15H4zM8 6V3h12v15h-6', '🎴🗂'),
    'tape':   (GOLD, C(8.5, 12, 2) + C(15.5, 12, 2), 'M2.500 6h19v12h-19z' + C(8.5, 12, 2) + C(15.5, 12, 2) + 'M8.500 14h7M8 18l1-1.500h6l1 1.500', '📼'),
    'palette':(GOLD, C(8, 9.5, 1.6) + C(13, 7.5, 1.6) + C(16.8, 11, 1.6), 'M12 3a9 9 0 1 0 0 18c1.800 0 2.300-1.200 1.700-2.500-.700-1.700.300-3 2-3H18c2 0 3-1.300 3-3.500C21 7 17 3 12 3zM8 9.500v.100M13 7.500v.100M16.800 11v.100M7.500 14v.100', '🎨'),
    'grad':   (GOLD, 'M12 5L1.800 10 12 15l10.200-5z', 'M12 5L1.800 10 12 15l10.200-5zM6 12.500V17c1.500 1.500 3.500 2.300 6 2.300s4.500-.800 6-2.300v-4.500M22.200 10v5.500', '🎓'),
    'book':   (GOLD, 'M5 3.500h3v17H5z', 'M5 3.500h14v17H5zM8.500 3.500v17M12 8h4M12 11.500h4M3 7.500h3M3 12h3M3 16.500h3', '📒'),
    'temple': (GOLD, 'M12 3L3 8.500h18z', 'M12 3L3 8.500h18zM5.500 8.500V17M10 8.500V17M14 8.500V17M18.500 8.500V17M3 20.500h18M4 17h16', '🏛'),
    'film':   (GOLD, 'M3.500 9h17v4h-17z', 'M3.500 9h17v11.500h-17zM3.500 9L3 5.500 19.500 3l.500 3.500zM8 9l2-4.500M14 9l2-5', '🎬'),
    'globe':  (BLUE, 'M12 3c5 5 5 13 0 18-5-5-5-13 0-18z', C(12, 12, 9) + 'M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18', '🌍🌐'),
    'ff':     (GOLD, 'M4 5l8 7-8 7z', 'M4 5l8 7-8 7zM12.500 5l8 7-8 7z', '⏩'),
    'link':   (GOLD, C(12, 12, 2), 'M10 14.500a4 4 0 0 1 0-5.700l3.500-3.500a4 4 0 0 1 5.700 5.700l-1.700 1.700M14 9.500a4 4 0 0 1 0 5.700l-3.500 3.500a4 4 0 0 1-5.700-5.700l1.700-1.700', '🔗'),
    'shirt':  (GOLD, 'M9 3.500a3 3 0 0 0 6 0l1 .500v5H8V4z', 'M9 3.500a3 3 0 0 0 6 0l6.500 3.500-2 4.500L17 10.500V21H7V10.500L4.500 11.500l-2-4.500z', '👕'),
    'boss':   (GOLD, 'M12 14.500l-1.700 2L12 21l1.700-4.500z', C(12, 7, 4) + 'M4 21c0-4 3-7 8-7s8 3 8 7zM12 14.500l-1.700 2L12 21l1.700-4.500z', '🧑'),
    'case':   (GOLD, 'M3 7.500h18V12H3z', 'M3 7.500h18v12.500H3zM8.500 7.500V4h7v3.500M3 12.500h18M12 11.500v2.500', '💼'),
    'bell':   (GOLD, 'M6 17V10.500a6 6 0 0 1 12 0V17z', 'M4 17.500c1.500-1 2-2.500 2-7a6 6 0 0 1 12 0c0 4.500.500 6 2 7zM10 20.500h4M12 4.500V3', '🔔'),
    'mute':   (RED, 'M6 17V10.500a6 6 0 0 1 12 0V17z', 'M4 17.500c1.500-1 2-2.500 2-7a6 6 0 0 1 12 0c0 4.500.500 6 2 7zM10 20.500h4M3.500 3.500l17 17', '🔕'),
    'tool':   (GOLD, 'M3.500 18l8-8 2.500 2.500-8 8z', 'M20.500 7a5 5 0 0 1-7 5.500L6 20.500a1.800 1.800 0 0 1-2.500-2.500l7.500-7.500A5 5 0 0 1 17 3.500L14 6.500l.500 3 3 .500z', '🛠🔧'),
    'target': (RED, C(12, 12, 4), C(12, 12, 9) + C(12, 12, 4.5) + 'M12 12v.100', '🎯'),
    'spark':  (GOLD, 'M10 4l1.800 5.200L17 11l-5.200 1.800L10 18l-1.800-5.200L3 11l5.200-1.800z', 'M10 4l1.800 5.200L17 11l-5.200 1.800L10 18l-1.800-5.200L3 11l5.200-1.800zM18.500 3v4M16.500 5h4M18.500 16v4M16.500 18h4', '✨'),
    'compass':(GOLD, 'M15.800 8.200l-2.300 5.300-5.300 2.300z', C(12, 12, 9) + 'M15.800 8.200l-2.300 5.300-5.300 2.300 2.300-5.300z', '🧭'),
    'ground': (GREEN, 'M7 13.500h10v4H7z', 'M2.500 9c0-2 4-3.500 9.500-3.500S21.500 7 21.500 9v7c0 2-4 3.500-9.500 3.500S2.500 18 2.500 16zM2.500 9c0 2 4 3.500 9.500 3.500S21.500 11 21.500 9M7 12v6.500M17 12v6.500', '🏟'),
    'bug':    (GOLD, 'M12 9h4.500v5.500A4.500 4.500 0 0 1 12 19z', 'M7.500 9h9v5.500a4.500 4.500 0 0 1-9 0zM9 9a3 3 0 0 1 6 0M12 9v10M3.500 8l4 2.500M20.500 8l-4 2.500M3 14h4.500M21 14h-4.500M4 20l4-3M20 20l-4-3', '🐞'),
    'tv':     (GOLD, 'M10 10.500l5 3-5 3z', 'M3 7.500h18v12H3zM8 3.500l4 4 4-4M10 10.500l5 3-5 3z', '📺'),
    'gift':   (GOLD, 'M10.500 8.500h3v12h-3z', 'M3.500 8.500h17V12h-17zM5 12v8.500h14V12M12 8.500v12M12 8.500C8 8.500 6.500 7 7.500 5s4-.500 4.500 3.500C12.500 4.500 15.500 3 16.500 5s-.500 3.500-4.500 3.500', '🎁'),
    'read':   (GOLD, 'M12 6.500C14 5 17 4.500 21 5v13c-4-.500-7 0-9 1.500z', 'M12 6.500C10 5 7 4.500 3 5v13c4-.500 7 0 9 1.500 2-1.500 5-2 9-1.500V5c-4-.500-7 0-9 1.500zM12 6.500v13', '📖'),
    'finish': (GOLD, 'M5 4h7v5H5zM12 9h7v5h-7z', 'M5 21V4h14v10H5M12 4v10M5 9h14', '🏁'),
    'power':  (GREEN, 'M4 9h8v6H4z', 'M3 8h16v8H3zM21.500 11v2M7 11v2M10.500 11v2', '🔋'),
    'people': (GOLD, C(9, 8, 3.5), C(9, 8, 3.5) + 'M2.500 20c0-3.500 2.700-6 6.500-6s6.500 2.500 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.800 3.500 2.800 3.500 5.500', '👥'),
    'lock':   (GOLD, 'M5 11h14v9.500H5z', 'M5 11h14v9.500H5zM8 11V7.500a4 4 0 0 1 8 0V11M12 14.500v2.500', '🔒'),
    'place':  (RED, C(12, 10, 2.8), 'M12 21.500c-4.500-5-7-8-7-11.500a7 7 0 0 1 14 0c0 3.500-2.500 6.500-7 11.500z' + C(12, 10, 2.5), '📍'),
    'trash':  (GOLD, 'M6.500 9h11v3h-11z', 'M4 6.500h16M9 6.500V3.500h6v3M6 6.500l1 14h10l1-14M10 10.500v6M14 10.500v6', '🗑'),
    'home':   (GOLD, 'M9.500 14h5v6.500h-5z', 'M3 11.500L12 3.500l9 8M5.500 9.500v11h13v-11M9.500 20.500V14h5v6.500', '🏠'),
    'fall':   (RED, 'M3.500 8l6 5 3-3 7.500 7.500v3H3.500z', 'M3.500 3.500v17h17M7 7l4 5 3.500-3L20 15M20 10.500V15h-4.500', '📉'),
    'ticket': (GOLD, 'M3 7h5.500v10H3z', 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM9 7v2M9 11v2M9 15v2', '🎟🎫'),
}

UPM, STROKE = 960, 2.0
K = UPM * 1.2 / 24             # 24-box icon -> 1.2em, as large as an emoji
DY = 880                       # font y of the icon's top edge
ADV = int(UPM * 1.26)


class SkPen(BasePen):
    def __init__(self, path): super().__init__(None); self.p = path
    def _moveTo(self, a): self.p.moveTo(*a)
    def _lineTo(self, a): self.p.lineTo(*a)
    def _curveToOne(self, a, b, c): self.p.cubicTo(*a, *b, *c)
    def _qCurveToOne(self, a, b): self.p.quadTo(*a, *b)
    def _closePath(self): self.p.close()


def outline(d, stroke):
    p = skia.Path(); parse_path(d, SkPen(p))
    if stroke:
        paint = skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=STROKE, StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
        q = skia.Path(); paint.getFillPath(p, q, None, 8.0); p = q
    return skia.Simplify(p) or p


def wind(value):
    """Simplify leaves even-odd contours; TrueType fills by winding. Turn every other nesting level around."""
    out, cs, cur = [], [], []
    for op in value:
        cur.append(op)
        if op[0] == 'closePath': cs.append(cur); cur = []
    poly = [[pt for op in c for pt in op[1]] for c in cs]
    area = lambda q: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1]))
    def inside(pt, q):
        r = False
        for a, b in zip(q, q[1:] + q[:1]):
            if (a[1] > pt[1]) != (b[1] > pt[1]) and pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]: r = not r
        return r
    for i, c in enumerate(cs):
        a = poly[i]; mid = ((a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2)
        hole = sum(1 for j, q in enumerate(poly) if j != i and inside(mid, q)) % 2
        rec = RecordingPen(); rec.value = c
        if (area(a) < 0) == bool(hole):      # outer clockwise, hole the other way
            r2 = RecordingPen(); rec.replay(ReverseContourPen(r2)); rec = r2
        out += rec.value
    return out


def glyph(d, stroke):
    tt = TTGlyphPen(None); rec = RecordingPen(); pen = Cu2QuPen(rec, 6, reverse_direction=False)
    xy = lambda q: (q.fX * K + (ADV - 24 * K) / 2, DY - q.fY * K)
    opened = False
    for verb, pts in outline(d, stroke):
        if verb == skia.Path.kMove_Verb:
            if opened: pen.closePath()
            pen.moveTo(xy(pts[0])); opened = True
        elif verb == skia.Path.kLine_Verb: pen.lineTo(xy(pts[1]))
        elif verb == skia.Path.kQuad_Verb: pen.qCurveTo(xy(pts[1]), xy(pts[2]))
        elif verb == skia.Path.kConic_Verb: pen.qCurveTo(xy(pts[1]), xy(pts[2]))
        elif verb == skia.Path.kCubic_Verb: pen.curveTo(xy(pts[1]), xy(pts[2]), xy(pts[3]))
        elif verb == skia.Path.kClose_Verb:
            if opened: pen.closePath()
            opened = False
    if opened: pen.closePath()
    rec.value = wind(rec.value); rec.replay(tt)
    return tt.glyph()


def font():
    order, glyphs, cmap, colr = ['.notdef', 'zero', 'zwj'], {'zwj': TTGlyphPen(None).glyph(), '.notdef': TTGlyphPen(None).glyph(), 'zero': TTGlyphPen(None).glyph()}, {0xFE0F: 'zero', 0x200D: 'zwj'}, {}
    for n, (col, fill, line, emo) in ICONS.items():
        glyphs[n] = glyph(line, True); glyphs[n + '.a'] = glyph(fill, False); order += [n, n + '.a']
        colr[n] = [(n + '.a', col), (n, 0xFFFF)]
        for ch in emo: cmap[ord(ch)] = n
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({g: (0 if g in ('zero', 'zwj') else ADV, getattr(glyphs[g], 'xMin', 0) if glyphs[g].numberOfContours else 0) for g in order})
    fb.setupHorizontalHeader(ascent=850, descent=-110); fb.setupOS2(sTypoAscender=850, sTypoDescender=-110, usWinAscent=850, usWinDescent=110)
    fb.setupNameTable({'familyName': 'YgIco', 'styleName': 'Regular'}); fb.setupPost(keepGlyphNames=False)
    addOpenTypeFeaturesFromString(fb.font, 'languagesystem DFLT dflt; feature ccmp { sub boss zwj case by boss; } ccmp;')   # the joined 'manager' emoji
    fb.setupCOLR(colr); fb.setupCPAL([[tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1.,) for c in PALETTE]])
    fb.font['head'].created = fb.font['head'].modified = 3849984000
    fb.font.recalcTimestamp = False
    fb.font.flavor = 'woff2'; o = io.BytesIO(); fb.save(o)
    return o.getvalue(), sorted(cmap)


def block():
    data, cps = font()
    rng = ','.join('U+%X' % c for c in cps)
    return ('/* ico-font-v1: GENERATED by dev/icofont/build.py. Do not edit by hand. */\n'
            '@font-face{font-family:YgIco;font-weight:100 1000;src:url(data:font/woff2;base64,' + base64.b64encode(data).decode() + ') format("woff2");unicode-range:' + rng + '}\n'
            '/* ico-font-v1 end */'), len(data)


if __name__ == '__main__':
    b, n = block(); bad = 0
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    for ed in ('ai/SeasonRecapAI', 'basic/SeasonRecap'):
        p = os.path.join(root, ed, 'live', 'v6-bsv.css'); s = open(p, encoding='utf-8', newline='').read()
        t = re.sub(r'/\* ico-font-v1: GENERATED.*?/\* ico-font-v1 end \*/', lambda m: b, s, flags=re.S)
        if 'ico-font-v1 end' not in s: t = s.rstrip('\n') + '\n' + b + '\n'
        if t != s:
            bad = 1
            if '--check' not in sys.argv: open(p, 'w', encoding='utf-8', newline='').write(t)
    print('ico-font', len(ICONS), 'icons,', n, 'bytes', 'OUT OF DATE' if bad and '--check' in sys.argv else 'ok')
    sys.exit(bad if '--check' in sys.argv else 0)
