#!/usr/bin/env node
/**
 * Dark Souls 2: Scholar of the First Sin Achievement Tracker
 * Reads a DS2 save file and reports which items are needed for achievements.
 */

const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

// DS2 AES-128 encryption key (from SL2Bonfire project)
const DS2_KEY = Buffer.from([
    0x59, 0x9f, 0x9b, 0x69, 0x96, 0x40, 0xa5, 0x52,
    0x36, 0xee, 0x2d, 0x70, 0x83, 0x5e, 0xc7, 0x44
]);

// All spells required for achievements in SOTFS
const SORCERIES = [
    "Soul Arrow", "Great Soul Arrow", "Heavy Soul Arrow", "Great Heavy Soul Arrow",
    "Homing Soul Arrow", "Heavy Homing Soul Arrow", "Homing Soul Mass",
    "Homing Crystal Soul Mass", "Soul Spear", "Crystal Soul Spear", "Shockwave",
    "Soul Spear Barrage", "Soul Shower", "Soul Greatsword", "Soul Vortex",
    "Soul Bolt", "Soul Geyser", "Magic Weapon", "Great Magic Weapon",
    "Crystal Magic Weapon", "Strong Magic Shield", "Yearn", "Hush",
    "Fall Control", "Hidden Weapon", "Repair", "Cast Light", "Chameleon",
    "Unleash Magic", "Focus Souls", "Soul Flash"
];

const MIRACLES = [
    "Heal", "Med Heal", "Great Heal Excerpt", "Great Heal", "Soothing Sunlight",
    "Replenishment", "Resplendent Life", "Bountiful Sunlight", "Caressing Prayer",
    "Force", "Wrath of the Gods", "Emit Force", "Heavenly Thunder",
    "Lightning Spear", "Great Lightning Spear", "Sunlight Spear", "Soul Appease",
    "Blinding Bolt", "Magic Barrier", "Great Magic Barrier", "Homeward",
    "Guidance", "Sacred Oath", "Unveil", "Perseverance", "Sunlight Blade",
    "Denial", "Splintering Lightning Spear"
];

const PYROMANCIES = [
    "Fireball", "Fire Orb", "Great Fireball", "Great Chaos Fireball",
    "Firestorm", "Fire Tempest", "Chaos Storm", "Combustion", "Great Combustion",
    "Fire Whip", "Poison Mist", "Toxic Mist", "Acid Surge", "Lingering Flame",
    "Flame Swathe", "Forbidden Sun", "Flame Weapon", "Flash Sweat", "Iron Flesh",
    "Warmth", "Immolation", "Outcry", "Dance of Fire", "Fire Snake"
];

const HEXES = [
    "Dark Orb", "Dark Hail", "Dark Fog", "Affinity", "Dead Again", "Dark Weapon",
    "Whisper of Despair", "Repel", "Twisted Barricade", "Numbness",
    "Scraps of Life", "Darkstorm", "Resonant Soul", "Great Resonant Soul",
    "Climax", "Resonant Flesh", "Resonant Weapon", "Lifedrain Patch",
    "Profound Still", "Promised Walk of Peace", "Dark Greatsword", "Recollection",
    "Dark Dance"
];

const GESTURES = [
    "Point", "I won't bite", "Bow", "Wave", "Pumped Up", "Warcry",
    "Righty-ho!", "No way", "Welcome", "Fist Pump", "Duel bow", "Joy",
    "Warmup", "Hurrah!", "This one's me", "Have mercy!", "Prostration",
    "Decapitate", "Mock", "Praise the Sun"
];

// Spell hex IDs from Steam guide - complete mapping
const SPELL_IDS = {
    // Sorceries
    0x01D92CD0: "Soul Arrow",
    0x01D953E0: "Great Soul Arrow",
    0x01D97AF0: "Heavy Soul Arrow",
    0x01D9A200: "Great Heavy Soul Arrow",
    0x01D9C910: "Homing Soul Arrow",
    0x01D9F020: "Heavy Homing Soul Arrow",
    0x01DA1730: "Homing Soul Mass",
    0x01DA3E40: "Homing Crystal Soul Mass",
    0x01DA6550: "Soul Spear",
    0x01DA8C60: "Crystal Soul Spear",
    0x01DAB370: "Shockwave",
    0x01DADA80: "Soul Spear Barrage",
    0x01DB0190: "Soul Shower",
    0x01DB28A0: "Soul Greatsword",
    0x01DB4FB0: "Soul Vortex",
    0x01DB76C0: "Soul Bolt",
    0x01DB9DD0: "Soul Geyser",
    0x01DBBEE0: "Magic Weapon",
    0x01DBE5F0: "Great Magic Weapon",
    0x01DC0D00: "Crystal Magic Weapon",
    0x01DC3410: "Strong Magic Shield",
    0x01DC5B20: "Yearn",
    0x01DC8230: "Hush",
    0x01DCA940: "Fall Control",
    0x01DCD050: "Hidden Weapon",
    0x01DCF760: "Repair",
    0x01DD1E70: "Cast Light",
    0x01DD4580: "Chameleon",
    0x01DD6C90: "Unleash Magic",
    0x01EC1890: "Focus Souls",
    0x01EC3FA0: "Soul Flash",

    // Miracles
    0x01E86F10: "Heal",
    0x01E89620: "Med Heal",
    0x01E8BD30: "Great Heal Excerpt",
    0x01E8E440: "Great Heal",
    0x01E90B50: "Soothing Sunlight",
    0x01E93260: "Replenishment",
    0x01E95970: "Resplendent Life",
    0x01E98080: "Bountiful Sunlight",
    0x01E9A790: "Caressing Prayer",
    0x01E9CEA0: "Force",
    0x01E9F5B0: "Wrath of the Gods",
    0x01EA1CC0: "Emit Force",
    0x01EA43D0: "Heavenly Thunder",
    0x01EA6AE0: "Lightning Spear",
    0x01EA91F0: "Great Lightning Spear",
    0x01EAB900: "Sunlight Spear",
    0x01EAE010: "Soul Appease",
    0x01EB0720: "Blinding Bolt",
    0x01EB2E30: "Magic Barrier",
    0x01EB5540: "Great Magic Barrier",
    0x01EB7C50: "Homeward",
    0x01EBA360: "Guidance",
    0x01EBCA70: "Sacred Oath",
    0x01EBF180: "Unveil",
    0x01EC1890: "Perseverance",
    0x01EC3FA0: "Sunlight Blade",
    0x01EC66B0: "Denial",
    0x01ED02F0: "Splintering Lightning Spear",

    // Pyromancies
    0x01F7B150: "Fireball",
    0x01F7D860: "Fire Orb",
    0x01F7FF70: "Great Fireball",
    0x01F82680: "Great Chaos Fireball",
    0x01F84D90: "Firestorm",
    0x01F874A0: "Fire Tempest",
    0x01F89BB0: "Chaos Storm",
    0x01F8C2C0: "Combustion",
    0x01F8E9D0: "Great Combustion",
    0x01F910E0: "Fire Whip",
    0x01F937F0: "Poison Mist",
    0x01F95F00: "Toxic Mist",
    0x01F98610: "Acid Surge",
    0x01F9AD20: "Lingering Flame",
    0x01F9D430: "Flame Swathe",
    0x01F9FB40: "Forbidden Sun",
    0x01FA2250: "Flame Weapon",
    0x01FA4960: "Flash Sweat",
    0x01FA7070: "Iron Flesh",
    0x01FA9780: "Warmth",
    0x01FABE90: "Immolation",
    0x01FC1F20: "Outcry",
    0x01FC4630: "Dance of Fire",
    0x01FC6C40: "Fire Snake",

    // Hexes
    0x0206F390: "Dark Orb",
    0x02071AA0: "Dark Hail",
    0x020741B0: "Dark Fog",
    0x020768C0: "Affinity",
    0x02078FD0: "Dead Again",
    0x0207B6E0: "Dark Weapon",
    0x0207DDF0: "Whisper of Despair",
    0x02080500: "Repel",
    0x02082C10: "Twisted Barricade",
    0x02085320: "Numbness",
    0x02087A30: "Scraps of Life",
    0x0208A140: "Darkstorm",
    0x0208C850: "Resonant Soul",
    0x0208EF60: "Great Resonant Soul",
    0x02091670: "Climax",
    0x02093D80: "Resonant Flesh",
    0x02096490: "Resonant Weapon",
    0x02098BA0: "Lifedrain Patch",
    0x0209B2B0: "Profound Still",
    0x0216FD30: "Promised Walk of Peace",
    0x02172440: "Dark Greatsword",
    0x02174B50: "Recollection",
    0x021AC9B0: "Dark Dance",

    // Gestures
    0x03C14DC0: "Point",
    0x03C151A8: "I won't bite",
    0x03C15978: "Bow",
    0x03C16530: "Wave",
    0x03C16918: "Pumped Up",
    0x03C170E8: "Warcry",
    0x03C17CA0: "Righty-ho!",
    0x03C18088: "No way",
    0x03C15D60: "Welcome",
    0x03C19410: "Fist Pump",
    0x03C16148: "Duel bow",
    0x03C16D00: "Joy",
    0x03C174D0: "Warmup",
    0x03C178B8: "Hurrah!",
    0x03C18470: "This one's me",
    0x03C18858: "Have mercy!",
    0x03C18C40: "Prostration",
    0x03C19028: "Decapitate",
    0x03C197F8: "Mock",
    0x03C19FC8: "Praise the Sun"
};

class BND4Entry {
    constructor(data, offset, size) {
        this.data = data;
        this.offset = offset;
        this.size = size;
        this.decryptedData = null;
    }

    decrypt() {
        if (this.decryptedData !== null) {
            return this.decryptedData;
        }

        // Some entries might be unencrypted or have different format
        // Skip entries that are too small
        if (this.size < 16) {
            this.decryptedData = this.data.slice(this.offset, this.offset + this.size);
            return this.decryptedData;
        }

        try {
            // Read the IV (first 16 bytes of encrypted data)
            const iv = this.data.slice(this.offset, this.offset + 16);

            // Validate IV length
            if (iv.length !== 16) {
                this.decryptedData = this.data.slice(this.offset, this.offset + this.size);
                return this.decryptedData;
            }

            // Read encrypted data (skip IV)
            const encryptedData = this.data.slice(this.offset + 16, this.offset + this.size);

            // Decrypt using AES-128-CBC
            const decipher = crypto.createDecipheriv('aes-128-cbc', DS2_KEY, iv);
            decipher.setAutoPadding(true);

            const decrypted = Buffer.concat([
                decipher.update(encryptedData),
                decipher.final()
            ]);

            this.decryptedData = decrypted;
            return decrypted;
        } catch (error) {
            // If decryption fails, return raw data
            console.warn(`Warning: Failed to decrypt entry at offset ${this.offset}: ${error.message}`);
            this.decryptedData = this.data.slice(this.offset, this.offset + this.size);
            return this.decryptedData;
        }
    }
}

class SL2Parser {
    constructor(filepath) {
        this.filepath = filepath;
        this.entries = [];
    }

    parse() {
        const data = fs.readFileSync(this.filepath);

        // Verify BND4 header
        if (data.toString('ascii', 0, 4) !== 'BND4') {
            throw new Error('Not a valid BND4 file');
        }

        // Read number of entries (at offset 0x10)
        const numEntries = data.readUInt32LE(0x10);

        // Entry headers start at offset 0x40
        let entryOffset = 0x40;

        for (let i = 0; i < numEntries; i++) {
            // Parse entry header (32 bytes)
            // Offset 0x00: data size (8 bytes, but we only read lower 4)
            const dataSize = Number(data.readBigUInt64LE(entryOffset));
            // Offset 0x08: data offset (8 bytes, but we only read lower 4)
            const dataOff = Number(data.readBigUInt64LE(entryOffset + 8));

            const entry = new BND4Entry(data, dataOff, dataSize);
            this.entries.push(entry);

            entryOffset += 32;
        }

        return this.entries;
    }

    getActiveSlots() {
        if (this.entries.length === 0) {
            return [];
        }

        // For DS2, slot info is in the first entry
        const firstEntry = this.entries[0].decrypt();

        const activeSlots = [];
        // Check each of the 10 slots
        for (let i = 0; i < 10; i++) {
            // Slot occupancy at offset 892 + (496 * i)
            const offset = 892 + (496 * i);
            if (offset + 2 <= firstEntry.length) {
                // Check if slot is occupied
                const slotData = firstEntry.readUInt16LE(offset);
                if (slotData !== 0) {
                    activeSlots.push(i + 1);
                }
            }
        }

        return activeSlots;
    }
}

function searchForItems(decryptedData) {
    const foundItems = new Set();

    // Search for spell and gesture IDs in the decrypted data
    for (const [itemId, itemName] of Object.entries(SPELL_IDS)) {
        const id = parseInt(itemId);
        const idBuffer = Buffer.alloc(4);
        idBuffer.writeUInt32LE(id, 0);

        // Search for this ID in the data
        if (decryptedData.includes(idBuffer)) {
            foundItems.add(itemName);
        }
    }

    return foundItems;
}

function generateHtmlReport(foundItems, outputFile = "achievement_tracker.html") {
    function checkCategory(categoryName, allItems, found) {
        const missing = allItems.filter(s => !found.has(s));
        const foundCount = allItems.length - missing.length;
        const total = allItems.length;
        const complete = missing.length === 0;
        const percentage = total > 0 ? (foundCount / total * 100) : 0;

        return {
            name: categoryName,
            found: foundCount,
            total: total,
            missing: missing,
            complete: complete,
            percentage: percentage
        };
    }

    const categories = [
        checkCategory("Master of Sorcery", SORCERIES, foundItems),
        checkCategory("Master of Miracles", MIRACLES, foundItems),
        checkCategory("Master of Pyromancy", PYROMANCIES, foundItems),
        checkCategory("Master of Hexes", HEXES, foundItems),
        checkCategory("Gesture Maestro", GESTURES, foundItems),
    ];

    let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dark Souls 2 SOTFS - Achievement Tracker</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background-color: #1a1a1a;
            color: #e0e0e0;
        }
        h1 {
            color: #ff9800;
            text-align: center;
            border-bottom: 3px solid #ff9800;
            padding-bottom: 10px;
        }
        h2 {
            color: #ffa726;
            margin-top: 30px;
        }
        .achievement {
            background-color: #2d2d2d;
            border-left: 5px solid #666;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .achievement.complete {
            border-left-color: #4caf50;
        }
        .achievement.incomplete {
            border-left-color: #f44336;
        }
        .progress {
            background-color: #424242;
            border-radius: 10px;
            overflow: hidden;
            height: 25px;
            margin: 10px 0;
        }
        .progress-bar {
            background-color: #ff9800;
            height: 100%;
            text-align: center;
            line-height: 25px;
            color: white;
            font-weight: bold;
            transition: width 0.3s ease;
        }
        .achievement.complete .progress-bar {
            background-color: #4caf50;
        }
        .missing-list {
            background-color: #1a1a1a;
            padding: 15px;
            border-radius: 5px;
            margin-top: 10px;
        }
        .missing-list ul {
            columns: 2;
            -webkit-columns: 2;
            -moz-columns: 2;
        }
        .missing-list li {
            margin: 5px 0;
            color: #ffb74d;
        }
        .status-badge {
            display: inline-block;
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: bold;
            margin-left: 10px;
        }
        .status-complete {
            background-color: #4caf50;
            color: white;
        }
        .status-incomplete {
            background-color: #f44336;
            color: white;
        }
        .summary {
            background-color: #2d2d2d;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
            text-align: center;
        }
        .note {
            background-color: #424242;
            border-left: 4px solid #2196f3;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .note strong {
            color: #2196f3;
        }
        a {
            color: #2196f3;
            text-decoration: none;
        }
        a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <h1>Dark Souls 2: Scholar of the First Sin<br>Achievement Tracker</h1>

    <div class="note">
        <strong>Note:</strong> This tracker analyzes your save file to detect which spells and gestures you've collected.
        The tracker searches for item IDs in your decrypted save data to determine your progress.
    </div>
`;

    // Summary section
    const totalAchievements = categories.length;
    const completedAchievements = categories.filter(c => c.complete).length;

    html += `
    <div class="summary">
        <h2>Overall Progress</h2>
        <p style="font-size: 24px;">
            <strong>${completedAchievements} / ${totalAchievements}</strong> Item Collection Achievements Complete
        </p>
        <p style="font-size: 14px; color: #bbb; margin-top: 10px;">
            Tracking: Spells (Sorceries, Miracles, Pyromancies, Hexes) and Gestures
        </p>
    </div>
`;

    // Achievement details
    for (const cat of categories) {
        const statusClass = cat.complete ? "complete" : "incomplete";
        const statusBadge = `<span class="status-badge status-${statusClass}">${cat.complete ? "✓ COMPLETE" : "INCOMPLETE"}</span>`;

        html += `
    <div class="achievement ${statusClass}">
        <h2>${cat.name}${statusBadge}</h2>
        <div class="progress">
            <div class="progress-bar" style="width: ${cat.percentage}%;">
                ${cat.found} / ${cat.total} (${cat.percentage.toFixed(1)}%)
            </div>
        </div>
`;

        if (cat.missing.length > 0) {
            html += `
        <div class="missing-list">
            <strong>Missing Items (${cat.missing.length}):</strong>
            <ul>
`;
            for (const item of cat.missing.sort()) {
                html += `                <li>${item}</li>\n`;
            }

            html += `            </ul>
        </div>
`;
        } else {
            html += `
        <p style="color: #4caf50; font-weight: bold;">All items collected!</p>
`;
        }

        html += "    </div>\n";
    }

    html += `
    <div class="note">
        <strong>Sources:</strong>
        <ul>
            <li>Spell lists from <a href="https://darksouls2.wiki.fextralife.com">Fextralife Wiki</a></li>
            <li>Spell IDs from <a href="https://steamcommunity.com/sharedfiles/filedetails/?id=1576570642">Steam Community Guide</a></li>
            <li>Save file format from <a href="https://github.com/jtesta/souls_givifier">souls_givifier</a> and <a href="https://github.com/mi5hmash/SL2Bonfire">SL2Bonfire</a></li>
        </ul>
    </div>
</body>
</html>
`;

    fs.writeFileSync(outputFile, html, 'utf-8');
    return outputFile;
}

function main() {
    const saveFile = "DS2SOFS0000.sl2";

    if (!fs.existsSync(saveFile)) {
        console.error(`Error: Save file '${saveFile}' not found in current directory.`);
        process.exit(1);
    }

    console.log("Dark Souls 2 SOTFS Achievement Tracker");
    console.log("=".repeat(50));
    console.log(`Reading save file: ${saveFile}`);

    try {
        // Parse the save file
        const parser = new SL2Parser(saveFile);
        const entries = parser.parse();
        console.log(`Found ${entries.length} entries in save file`);

        // Get active slots
        const activeSlots = parser.getActiveSlots();
        console.log(`Active character slots: ${activeSlots.join(', ')}`);

        // Decrypt and analyze all entries
        let allFoundItems = new Set();

        console.log("\nAnalyzing save data for item IDs (spells & gestures)...");
        for (let i = 0; i < entries.length; i++) {
            const decrypted = entries[i].decrypt();
            const foundInEntry = searchForItems(decrypted);
            foundInEntry.forEach(item => allFoundItems.add(item));
        }

        console.log(`Found ${allFoundItems.size} unique items in save data`);

        console.log("\nGenerating HTML report...");
        const outputFile = generateHtmlReport(allFoundItems);
        console.log(`Report generated: ${outputFile}`);
        console.log("\nOpen the HTML file in your browser to view the tracker.");

    } catch (error) {
        console.error(`Error: ${error.message}`);
        console.error(error.stack);
        process.exit(1);
    }
}

main();
