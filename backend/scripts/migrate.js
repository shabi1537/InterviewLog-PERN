const { listMigrationFiles, applyToDisposableTarget } = require('../migrations/runner');

async function main() {
    const command = process.argv[2];
    if (command === 'inspect') {
        for (const name of listMigrationFiles()) process.stdout.write(`${name}\n`);
        return;
    }
    if (command === 'apply') {
        const applied = await applyToDisposableTarget();
        for (const migration of applied) process.stdout.write(`Applied ${migration.name}\n`);
        return;
    }
    throw new Error('Use migrate:inspect (offline) or migrate:apply (explicit disposable target only)');
}

main().catch((error) => {
    // Never print a driver error: it may contain a credential-bearing connection string.
    process.stderr.write(`Migration failed: ${[
        'Migration target configuration missing:',
        'Migration target confirmation does not match',
        'Migration database port must',
        'Migration target matches',
        'Migration target must use',
        'Migration target identity',
        'Migration target requires',
        'Migration refused:',
        'Initial migration refused:',
        'Explicit disposable database confirmation',
    ].some((prefix) => error.message.startsWith(prefix))
        ? error.message : 'database operation failed; inspect the isolated database and logs'}\n`);
    process.exitCode = 1;
});
