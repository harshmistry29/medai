const { execFileSync } = require('child_process');
const path = require('path');

const port = Number(process.argv[2] || process.env.PORT || 5000);
const workspaceRoot = path.resolve(__dirname, '..', '..').toLowerCase();

const runPowerShell = (command) => execFileSync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', command],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
).trim();

if (process.platform !== 'win32') {
    process.exit(0);
}

try {
    const query = [
        `$connections = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue;`,
        '$connections | ForEach-Object {',
        '  $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($_.OwningProcess)" -ErrorAction SilentlyContinue;',
        '  if ($proc) { "$($_.OwningProcess)|$($proc.CommandLine)" }',
        '}'
    ].join(' ');

    const output = runPowerShell(query);
    if (!output) {
        process.exit(0);
    }

    const listeners = output.split(/\r?\n/).filter(Boolean);
    for (const listener of listeners) {
        const [pidText, ...commandParts] = listener.split('|');
        const pid = Number(pidText);
        const commandLine = commandParts.join('|');
        const normalizedCommand = commandLine.toLowerCase();

        const isThisProjectServer = normalizedCommand.includes('server.js')
            && normalizedCommand.includes(workspaceRoot);

        if (!pid || !isThisProjectServer) {
            console.error(`Port ${port} is already used by another process: ${commandLine}`);
            console.error(`Stop that process or set a different PORT in server/.env.`);
            process.exit(1);
        }

        runPowerShell(`Stop-Process -Id ${pid} -Force`);
        console.log(`Stopped stale HealthSense AI server process on port ${port} (PID ${pid}).`);
    }
} catch (error) {
    if (error.code === 'EPERM' || error.code === 'EACCES') {
        console.warn(`Skipping automatic port cleanup because process inspection was blocked: ${error.message}`);
        process.exit(0);
    }

    console.error(`Could not inspect/free port ${port}: ${error.message}`);
    process.exit(1);
}
