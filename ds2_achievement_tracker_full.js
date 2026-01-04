#!/usr/bin/env node
/**
 * Dark Souls 2: Scholar of the First Sin - Complete Achievement Tracker
 * Reads a DS2 save file and reports progress on ALL achievements.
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
    "Homing Soul Arrow", "Heavy Homing Soul Arrow", "Homing Soulmass",
    "Homing Crystal Soulmass", "Soul Spear", "Crystal Soul Spear", "Shockwave",
    "Soul Spear Barrage", "Soul Shower", "Soul Greatsword", "Soul Vortex",
    "Soul Bolt", "Soul Geyser", "Magic Weapon", "Great Magic Weapon",
    "Crystal Magic Weapon", "Strong Magic Shield", "Yearn", "Hush",
    "Fall Control", "Hidden Weapon", "Repair", "Cast Light", "Chameleon",
    "Unleash Magic", "Soul Flash", "Focus Souls"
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

// All other achievements (manual tracking)
const ALL_ACHIEVEMENTS = {
    story: [
        { name: "This is Dark Souls", desc: "Die for the first time", points: 10 },
        { name: "The Heir", desc: "See the ending", points: 100 },
        { name: "Ancient Dragon", desc: "Acquire Ashen Mist Heart", points: 20 },
        { name: "King's Ring", desc: "Acquire the King's Ring", points: 20 }
    ],
    bosses: [
        { name: "Last Giant", desc: "Defeat The Last Giant", points: 20 },
        { name: "Sinner's Bonfire", desc: "Light primal bonfire in Sinner's Rise", points: 20 },
        { name: "Iron Keep Bonfire", desc: "Light primal bonfire in Iron Keep", points: 20 },
        { name: "Gulch Bonfire", desc: "Light primal bonfire in Black Gulch", points: 20 },
        { name: "Brightstone Bonfire", desc: "Light primal bonfire in Brightstone Cove", points: 20 },
        { name: "Looking Glass Knight", desc: "Defeat Looking Glass Knight", points: 20 },
        { name: "Vendrick", desc: "Defeat Vendrick", points: 50 }
    ],
    covenants: [
        { name: "Brilliant Covenant", desc: "Discover Heirs of the Sun", points: 10 },
        { name: "Protector Covenant", desc: "Discover Blue Sentinels", points: 10 },
        { name: "Sanguinary Covenant", desc: "Discover Brotherhood of Blood", points: 10 },
        { name: "Covenant of the Meek", desc: "Discover Way of the Blue", points: 10 },
        { name: "Gnawing Covenant", desc: "Discover Rat King Covenant", points: 10 },
        { name: "Clangorous Covenant", desc: "Discover Bell Keepers", points: 10 },
        { name: "Covenant of Ancients", desc: "Discover Dragon Remnants", points: 10 },
        { name: "Covenant of the Fittest", desc: "Discover Company of Champions", points: 10 },
        { name: "Abysmal Covenant", desc: "Discover Pilgrims of Dark", points: 10 }
    ],
    npcs: [
        { name: "Lucatiel's Trophy", desc: "Inherit Lucatiel of Mirrah's equipment", points: 30 },
        { name: "Smith for Life", desc: "Inherit Steady Hand McDuff's equipment", points: 30 },
        { name: "Garrulous Miser", desc: "Inherit Laddersmith Gilligan's equipment", points: 30 },
        { name: "Moonlight Greatsword", desc: "Inherit Benhart of Jugo's equipment", points: 30 },
        { name: "Holder of the Fort", desc: "Inherit Captain Drummond's equipment", points: 30 },
        { name: "Reflections of Disembodiment", desc: "Inherit Head of Vengarl's equipment", points: 30 }
    ],
    other: [
        { name: "Curious Map", desc: "Light all flames on the map of Majula", points: 30 },
        { name: "Change of Clothes", desc: "Give Rosabeth armor", points: 30 },
        { name: "Gathering of Exiles", desc: "Increase Majula population to max", points: 30 },
        { name: "Supreme Weapon", desc: "Reinforce a weapon to its limit (+10)", points: 50 },
        { name: "Selfless Giver", desc: "Max-out devotion to any covenant", points: 50 }
    ]
};

// Item IDs for save file format (validated against actual save data)
const SPELL_IDS = {
    // Validation - items every player should have
    0x0395E478: "Estus Flask",
    0x03990540: "Darksign",
    0x0398F1B8: "Aged Feather",

    // Sorceries
    0x01D92CD0: "Soul Arrow",
    0x01D953E0: "Great Soul Arrow",
    0x01D97AF0: "Heavy Soul Arrow",
    0x01D9A200: "Great Heavy Soul Arrow",
    0x01D9C910: "Homing Soul Arrow",
    0x01D9F020: "Heavy Homing Soul Arrow",
    0x01DA1730: "Homing Soulmass",
    0x01DA3E40: "Homing Crystal Soulmass",
    0x01DA6550: "Soul Spear",
    0x01DA8C60: "Crystal Soul Spear",
    0x01DAB370: "Shockwave",
    0x01DADA80: "Soul Spear Barrage",
    0x01DB0190: "Soul Shower",
    0x01DB28A0: "Soul Greatsword",
    0x01DB4FB0: "Soul Vortex",
    0x01DB76C0: "Soul Bolt",
    0x01DB9DD0: "Soul Geyser",
    0x01DBC4E0: "Magic Weapon",
    0x01DBEBF0: "Great Magic Weapon",
    0x01DC1300: "Crystal Magic Weapon",
    0x01DC3A10: "Strong Magic Shield",
    0x01DC6120: "Yearn",
    0x01DC8830: "Hush",
    0x01DCAF40: "Fall Control",
    0x01DCD650: "Hidden Weapon",
    0x01DCFD60: "Repair",
    0x01DD2470: "Cast Light",
    0x01DD4B80: "Chameleon",
    0x01DD7290: "Unleash Magic",
    0x01DD99A0: "Soul Flash",
    0x01DDC0B0: "Focus Souls",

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
    0x01ECDBE0: "Denial",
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
    0x01FC1E20: "Fire Snake",
    0x01FC4530: "Dance of Fire",
    0x01FC6C40: "Outcry",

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

        if (this.size < 16) {
            this.decryptedData = this.data.slice(this.offset, this.offset + this.size);
            return this.decryptedData;
        }

        try {
            const iv = this.data.slice(this.offset, this.offset + 16);

            if (iv.length !== 16) {
                this.decryptedData = this.data.slice(this.offset, this.offset + this.size);
                return this.decryptedData;
            }

            const encryptedData = this.data.slice(this.offset + 16, this.offset + this.size);
            const decipher = crypto.createDecipheriv('aes-128-cbc', DS2_KEY, iv);
            decipher.setAutoPadding(true);

            const decrypted = Buffer.concat([
                decipher.update(encryptedData),
                decipher.final()
            ]);

            this.decryptedData = decrypted;
            return decrypted;
        } catch (error) {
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

        if (data.toString('ascii', 0, 4) !== 'BND4') {
            throw new Error('Not a valid BND4 file');
        }

        const numEntries = data.readUInt32LE(0x10);
        let entryOffset = 0x40;

        for (let i = 0; i < numEntries; i++) {
            const dataSize = Number(data.readBigUInt64LE(entryOffset));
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

        const firstEntry = this.entries[0].decrypt();
        const activeSlots = [];

        for (let i = 0; i < 10; i++) {
            const offset = 892 + (496 * i);
            if (offset + 2 <= firstEntry.length) {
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

    for (const [itemId, itemName] of Object.entries(SPELL_IDS)) {
        const id = parseInt(itemId);
        const idBuffer = Buffer.alloc(4);
        idBuffer.writeUInt32LE(id, 0);

        if (decryptedData.includes(idBuffer)) {
            foundItems.add(itemName);
        }
    }

    return foundItems;
}

function generateHtmlReport(foundItems, outputFile = "achievement_tracker.html") {
    function checkCategory(categoryName, allItems, found) {
        const missing = allItems.filter(s => !found.has(s));
        const foundList = allItems.filter(s => found.has(s));
        const foundCount = foundList.length;
        const total = allItems.length;
        const complete = missing.length === 0;
        const percentage = total > 0 ? (foundCount / total * 100) : 0;

        return {
            name: categoryName,
            found: foundCount,
            foundList: foundList,
            total: total,
            missing: missing,
            complete: complete,
            percentage: percentage
        };
    }

    const collectibleCategories = [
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
    <title>Dark Souls 2 SOTFS - Complete Achievement Tracker</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            max-width: 1400px;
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
        h3 {
            color: #ffb74d;
            margin-top: 20px;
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
        .tabs {
            display: flex;
            gap: 10px;
            margin: 15px 0;
        }
        .tab-button {
            padding: 10px 20px;
            background-color: #424242;
            border: none;
            color: #e0e0e0;
            cursor: pointer;
            border-radius: 5px 5px 0 0;
            font-weight: bold;
            transition: background-color 0.3s;
        }
        .tab-button:hover {
            background-color: #555;
        }
        .tab-button.active {
            background-color: #ff9800;
            color: white;
        }
        .tab-content {
            display: none;
            background-color: #1a1a1a;
            padding: 15px;
            border-radius: 0 5px 5px 5px;
        }
        .tab-content.active {
            display: block;
        }
        .item-list ul {
            columns: 2;
            -webkit-columns: 2;
            -moz-columns: 2;
        }
        .item-list li {
            margin: 5px 0;
        }
        .missing-item {
            color: #ffb74d;
        }
        .found-item {
            color: #81c784;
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
        .checklist {
            background-color: #2d2d2d;
            padding: 15px;
            margin: 10px 0;
            border-radius: 5px;
        }
        .checklist-item {
            padding: 8px;
            margin: 5px 0;
            background-color: #1a1a1a;
            border-radius: 3px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .points {
            color: #ff9800;
            font-weight: bold;
            font-size: 0.9em;
        }
        .category-section {
            margin: 30px 0;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        .stat-card {
            background-color: #2d2d2d;
            padding: 15px;
            border-radius: 5px;
            text-align: center;
        }
        .stat-number {
            font-size: 32px;
            font-weight: bold;
            color: #ff9800;
        }
        .stat-label {
            color: #bbb;
            font-size: 14px;
            margin-top: 5px;
        }
    </style>
</head>
<body>
    <h1>Dark Souls 2: Scholar of the First Sin<br>Complete Achievement Tracker</h1>

    <div class="note">
        <strong>Note:</strong> This tracker analyzes your save file to automatically detect collected spells and gestures.
        Other achievements are provided as a manual checklist for you to track your progress.
    </div>
`;

    // Calculate total achievements
    const totalCollectible = collectibleCategories.length;
    const completedCollectible = collectibleCategories.filter(c => c.complete).length;

    const totalOther = Object.values(ALL_ACHIEVEMENTS).reduce((sum, arr) => sum + arr.length, 0);
    const totalAll = totalCollectible + totalOther;

    html += `
    <div class="summary">
        <h2>Overall Achievement Progress</h2>
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-number">${completedCollectible}/${totalCollectible}</div>
                <div class="stat-label">Auto-Tracked<br>Collectibles</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">0/${totalOther}</div>
                <div class="stat-label">Manual Checklist<br>Achievements</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${completedCollectible}/${totalAll}</div>
                <div class="stat-label">Total<br>Achievements</div>
            </div>
        </div>
    </div>

    <h2>📊 Auto-Tracked: Collectible Achievements</h2>
    <p style="color: #bbb;">These achievements are automatically tracked by analyzing your save file.</p>
`;

    // Collectible achievements with tabs
    for (const cat of collectibleCategories) {
        const statusClass = cat.complete ? "complete" : "incomplete";
        const statusBadge = `<span class="status-badge status-${statusClass}">${cat.complete ? "✓ COMPLETE" : "INCOMPLETE"}</span>`;
        const catId = cat.name.replace(/\s+/g, '-').toLowerCase();

        html += `
    <div class="achievement ${statusClass}">
        <h3>${cat.name}${statusBadge}</h3>
        <div class="progress">
            <div class="progress-bar" style="width: ${cat.percentage}%;">
                ${cat.found} / ${cat.total} (${cat.percentage.toFixed(1)}%)
            </div>
        </div>
`;

        if (cat.complete) {
            html += `<p style="color: #4caf50; font-weight: bold;">All items collected!</p>`;
        } else {
            html += `
        <div class="tabs">
            <button class="tab-button active" onclick="showTab('${catId}', 'missing')">Missing (${cat.missing.length})</button>
            <button class="tab-button" onclick="showTab('${catId}', 'found')">Found (${cat.found})</button>
        </div>
        <div id="${catId}-missing" class="tab-content active item-list">
            <ul>
${cat.missing.sort().map(item => `                <li class="missing-item">❌ ${item}</li>`).join('\n')}
            </ul>
        </div>
        <div id="${catId}-found" class="tab-content item-list">
            <ul>
${cat.foundList.sort().map(item => `                <li class="found-item">✓ ${item}</li>`).join('\n')}
            </ul>
        </div>
`;
        }

        html += "    </div>\n";
    }

    // Manual achievement checklists
    html += `
    <h2>📝 Manual Checklist: Other Achievements</h2>
    <p style="color: #bbb;">Track these achievements manually by checking them off as you complete them.</p>
`;

    const categoryTitles = {
        story: "Story & Progress",
        bosses: "Boss Defeats & Bonfires",
        covenants: "Covenant Discoveries",
        npcs: "NPC Questlines",
        other: "Miscellaneous"
    };

    for (const [catKey, achievements] of Object.entries(ALL_ACHIEVEMENTS)) {
        html += `
    <div class="category-section">
        <h3>${categoryTitles[catKey]} (${achievements.length} achievements)</h3>
        <div class="checklist">
`;
        for (const ach of achievements) {
            html += `
            <div class="checklist-item">
                <div>
                    <strong>${ach.name}</strong><br>
                    <span style="color: #bbb; font-size: 0.9em;">${ach.desc}</span>
                </div>
                <span class="points">${ach.points}G</span>
            </div>
`;
        }
        html += `
        </div>
    </div>
`;
    }

    html += `
    <div class="note">
        <strong>Sources:</strong>
        <ul>
            <li>Spell & Gesture lists from <a href="https://darksouls2.wiki.fextralife.com">Fextralife Wiki</a></li>
            <li>Item IDs from <a href="https://steamcommunity.com/sharedfiles/filedetails/?id=1576570642">Steam Community Guide</a></li>
            <li>Save file format from <a href="https://github.com/jtesta/souls_givifier">souls_givifier</a> and <a href="https://github.com/mi5hmash/SL2Bonfire">SL2Bonfire</a></li>
        </ul>
    </div>

    <script>
        function showTab(category, tabName) {
            // Hide all tabs for this category
            const missingTab = document.getElementById(category + '-missing');
            const foundTab = document.getElementById(category + '-found');

            if (missingTab) missingTab.classList.remove('active');
            if (foundTab) foundTab.classList.remove('active');

            // Show selected tab
            const selectedTab = document.getElementById(category + '-' + tabName);
            if (selectedTab) selectedTab.classList.add('active');

            // Update button states
            const buttons = document.querySelectorAll('.tab-button');
            buttons.forEach(btn => {
                if (btn.textContent.toLowerCase().includes(tabName)) {
                    const parent = btn.closest('.achievement');
                    if (parent && parent.querySelector('h3').textContent.includes(category.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '))) {
                        btn.classList.add('active');
                    }
                } else {
                    const parent = btn.closest('.achievement');
                    if (parent && parent.querySelector('h3').textContent.includes(category.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '))) {
                        btn.classList.remove('active');
                    }
                }
            });
        }
    </script>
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

    console.log("Dark Souls 2 SOTFS - Complete Achievement Tracker");
    console.log("=".repeat(55));
    console.log(`Reading save file: ${saveFile}`);

    try {
        const parser = new SL2Parser(saveFile);
        const entries = parser.parse();
        console.log(`Found ${entries.length} entries in save file`);

        const activeSlots = parser.getActiveSlots();
        console.log(`Active character slots: ${activeSlots.join(', ')}`);

        let allFoundItems = new Set();

        console.log("\nAnalyzing save data for collectibles (spells & gestures)...");
        for (let i = 0; i < entries.length; i++) {
            const decrypted = entries[i].decrypt();
            const foundInEntry = searchForItems(decrypted);
            foundInEntry.forEach(item => allFoundItems.add(item));
        }

        // Validation check
        const validationItems = ["Estus Flask", "Darksign", "Aged Feather"];
        const validationFound = validationItems.filter(item => allFoundItems.has(item));
        console.log(`\nValidation: Found ${validationFound.length}/3 control items (${validationFound.join(', ')})`);

        console.log(`Found ${allFoundItems.size} unique collectible items in save data`);

        console.log("\nGenerating comprehensive HTML report...");
        const outputFile = generateHtmlReport(allFoundItems);
        console.log(`Report generated: ${outputFile}`);
        console.log("\nOpen the HTML file in your browser to view:");
        console.log("  - Auto-tracked collectible achievements");
        console.log("  - Tabbed view of missing/found items");
        console.log("  - Manual checklist for all other achievements");

    } catch (error) {
        console.error(`Error: ${error.message}`);
        console.error(error.stack);
        process.exit(1);
    }
}

main();
