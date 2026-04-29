import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.join(__dirname, '..');
const BACKUP_ROOT = path.join(ROOT_DIR, 'backups');

async function createBackup() {
    try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const folderName = process.argv[2] || `backup-${timestamp}`;
        const backupFolder = path.join(BACKUP_ROOT, folderName);


        console.log(`🚀 Starting backup: ${timestamp}...`);

        // Create backup root if not exists
        await fs.ensureDir(BACKUP_ROOT);
        await fs.ensureDir(backupFolder);

        const itemsToBackup = [
            { src: 'client/src', dest: 'client/src' },
            { src: 'client/index.html', dest: 'client/index.html' },
            { src: 'server', dest: 'server', filter: (src) => !src.includes('node_modules') },
            { src: 'package.json', dest: 'package.json' },
            { src: 'CHANGELOG_FINAL.txt', dest: 'CHANGELOG_FINAL.txt' },
            { src: 'server/.env', dest: 'server/.env' }
        ];

        for (const item of itemsToBackup) {
            const srcPath = path.join(ROOT_DIR, item.src);
            const destPath = path.join(backupFolder, item.dest);

            if (await fs.pathExists(srcPath)) {
                await fs.copy(srcPath, destPath, { filter: item.filter });
                console.log(`✅ Backed up: ${item.src}`);
            } else {
                console.warn(`⚠️ Skipping missing item: ${item.src}`);
            }
        }

        console.log(`\n🎉 Backup complete! Saved to: ${backupFolder}`);
        console.log(`To restore, just copy the files back to the root directory.`);

    } catch (err) {
        console.error('❌ Backup failed:', err);
    }
}

createBackup();
