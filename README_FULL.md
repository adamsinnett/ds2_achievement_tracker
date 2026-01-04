# Dark Souls 2: Scholar of the First Sin - Complete Achievement Tracker

This tool analyzes your Dark Souls 2 SOTFS save file and generates a comprehensive HTML report showing your progress toward ALL 36 achievements in the game.

## Features

### Auto-Tracked Collectibles
Automatically detects collected items from your save file:
- **Master of Sorcery** (31 sorceries)
- **Master of Miracles** (28 miracles)
- **Master of Pyromancy** (24 pyromancies)
- **Master of Hexes** (23 hexes)
- **Gesture Maestro** (20 gestures)

### Tabbed Interface
For each collectible achievement:
- **Missing Tab**: Shows items you still need to find (with ❌)
- **Found Tab**: Shows items you've already collected (with ✓)

### Manual Checklists
Provides organized checklists for all other achievements:
- **Story & Progress** (4 achievements)
- **Boss Defeats & Bonfires** (7 achievements)
- **Covenant Discoveries** (9 achievements)
- **NPC Questlines** (6 achievements)
- **Miscellaneous** (5 achievements)

## Requirements

- Node.js (already installed on your system)
- Your DS2SOFS0000.sl2 save file in the same directory

## Usage

Run the complete tracker:
```bash
node ds2_achievement_tracker_full.js
```

This will generate `achievement_tracker.html` with:
1. **Overall stats** showing progress across all categories
2. **Auto-tracked achievements** with tabbed missing/found items
3. **Manual checklists** for all other achievements

## Your Current Progress

Based on your save file analysis:

### ✅ Auto-Tracked (1/5 Complete)
- **Master of Sorcery**: 12/31 (38.7%) - Missing 19 spells
- **Master of Miracles**: 20/28 (71.4%) - Missing 8 spells
- **Master of Pyromancy**: 13/24 (54.2%) - Missing 11 spells
- **Master of Hexes**: 9/23 (39.1%) - Missing 14 spells
- **Gesture Maestro**: 20/20 (100%) ✓ **COMPLETE!**

### 📝 Manual Checklist (0/31 Tracked)
- Story & Progress: 4 achievements
- Boss Defeats & Bonfires: 7 achievements
- Covenant Discoveries: 9 achievements
- NPC Questlines: 6 achievements
- Miscellaneous: 5 achievements

**Total: 1/36 achievements auto-confirmed**

## Report Features

### Interactive Tabs
Click between "Missing" and "Found" tabs to:
- Focus on what you need to find
- Review what you've already collected
- Track progress over time

### Visual Progress Bars
- Green bars for completed achievements
- Orange bars showing partial progress
- Percentage completion for each category

### Smart Organization
- Collectibles organized by spell type
- Other achievements grouped by category
- Point values shown for each achievement

## Technical Details

The tool:
- Parses BND4 container format used by Dark Souls 2
- Decrypts USER_DATA entries using AES-128-CBC encryption
- Uses the DS2 encryption key from the SL2Bonfire project
- Searches for 106 unique item IDs across all character slots
- Generates an interactive HTML report with JavaScript tabs

## File Structure

```
ds2_achievement_tracker_full.js  - Complete tracker script
achievement_tracker.html         - Your personalized report
DS2SOFS0000.sl2                 - Your save file
```

## Sources

All data sourced from official community wikis and modding documentation:

- [Trophy & Achievement Guide - Fextralife Wiki](https://darksouls2.wiki.fextralife.com/Trophy+&+Achievement+Guide)
- [Sorceries - Fextralife Wiki](https://darksouls2.wiki.fextralife.com/Sorceries)
- [Miracles - Fextralife Wiki](https://darksouls2.wiki.fextralife.com/Miracles)
- [Hexes - Fextralife Wiki](https://darksouls2.wiki.fextralife.com/Hexes)
- [Pyromancies - Fextralife Wiki](https://darksouls2.wiki.fextralife.com/Pyromancies)
- [Gestures - Fextralife Wiki](https://darksouls2.wiki.fextralife.com/Gestures)
- [List of HEX IDs SOTFS Edition - Steam Community](https://steamcommunity.com/sharedfiles/filedetails/?id=1576570642)
- [souls_givifier - GitHub](https://github.com/jtesta/souls_givifier)
- [SL2Bonfire - GitHub](https://github.com/mi5hmash/SL2Bonfire)
- [Souls Modding - SL2 Files](https://sites.google.com/view/soulsmods/file-formats/sl2-files)

## Notes

- The tracker detects spells and gestures by searching for their hex IDs in your save data
- Make sure your save file (DS2SOFS0000.sl2) is in the same directory as the script
- The HTML report uses a Dark Souls-themed color scheme with orange/green accents
- You can run the script multiple times to track your progress as you play
- The tracker analyzes all character slots in your save file
- Manual achievements cannot be auto-detected and are provided as reference checklists

## Congratulations!

You've already completed the **Gesture Maestro** achievement! 🎉

Keep using this tracker as you work toward the remaining achievements. Good luck, skeleton!
