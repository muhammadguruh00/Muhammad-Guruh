// Script untuk auto-update version (opsional)
const fs = require('fs');
const versionFile = './version.json';

function updateVersion(type = 'patch') {
    const versionData = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
    const [major, minor, patch] = versionData.version.split('.').map(Number);
    
    let newVersion;
    switch(type) {
        case 'major':
            newVersion = `${major + 1}.0.0`;
            break;
        case 'minor':
            newVersion = `${major}.${minor + 1}.0`;
            break;
        case 'patch':
        default:
            newVersion = `${major}.${minor}.${patch + 1}`;
    }
    
    versionData.version = newVersion;
    versionData.lastUpdated = new Date().toISOString();
    
    fs.writeFileSync(versionFile, JSON.stringify(versionData, null, 2));
    console.log(`✅ Version updated to v${newVersion}`);
}

// Usage: node update-version.js [major|minor|patch]
const updateType = process.argv[2] || 'patch';
updateVersion(updateType);