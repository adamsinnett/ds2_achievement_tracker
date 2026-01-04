# Dark Souls 2: Scholar of the First Sin Achievement Tracker

This tool analyzes your Dark Souls 2 SOTFS save file and generates an HTML report showing which spells you still need to collect for the Master achievements.

## Requirements

- Node.js (already installed on your system)
- Your DS2SOFS0000.sl2 save file in the same directory

## Usage

Run the tracker:
```bash
node ds2_achievement_tracker.js
```

This will:
1. Parse your save file
2. Decrypt the character data using the DS2 encryption key
3. Search for spell IDs in your save data
4. Generate an HTML report: `achievement_tracker.html`

## Open the Report

Open `achievement_tracker.html` in your web browser to view:
- Overall progress (1/5 achievements complete)
- Progress for each category:
  - Master of Sorcery (31 sorceries)
  - Master of Miracles (28 miracles)
  - Master of Pyromancy (24 pyromancies)
  - Master of Hexes (23 hexes)
  - Gesture Maestro (20 gestures)
- Detailed lists of missing items for each achievement

## Your Current Progress

Based on your save file:
- **Master of Sorcery**: 12/31 (38.7%) - Missing 19 spells
- **Master of Miracles**: 20/28 (71.4%) - Missing 8 spells
- **Master of Pyromancy**: 13/24 (54.2%) - Missing 11 spells
- **Master of Hexes**: 9/23 (39.1%) - Missing 14 spells
- **Gesture Maestro**: 20/20 (100%) - ✓ COMPLETE!

## Technical Details

The tool:
- Parses BND4 container format used by Dark Souls 2
- Decrypts USER_DATA entries using AES-128-CBC encryption
- Uses the DS2 encryption key from the SL2Bonfire project
- Searches for item IDs (hex values) in the decrypted save data
- Tracks all 106 collectible items:
  - 31 Sorceries
  - 28 Miracles
  - 24 Pyromancies
  - 23 Hexes
  - 20 Gestures
- Compares found items against complete lists from Fextralife Wiki

## Sources

- Spell lists: [Fextralife Wiki](https://darksouls2.wiki.fextralife.com)
- Spell IDs: [Steam Community Guide](https://steamcommunity.com/sharedfiles/filedetails/?id=1576570642)
- Save file format: [souls_givifier](https://github.com/jtesta/souls_givifier) and [SL2Bonfire](https://github.com/mi5hmash/SL2Bonfire)

## Notes

- The tracker detects spells and gestures by searching for their hex IDs in your save data
- Make sure your save file (DS2SOFS0000.sl2) is in the same directory as the script
- The HTML report uses a Dark Souls-themed color scheme
- You can run the script multiple times to track your progress as you collect more items
- The tracker analyzes all character slots in your save file

## Congratulations!

You've already completed the **Gesture Maestro** achievement! You have all 20 gestures.
