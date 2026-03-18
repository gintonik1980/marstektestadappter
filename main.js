'use strict';

const utils = require('@iobroker/adapter-core');
const dgram = require('dgram');

class MarstekLocal extends utils.Adapter {
    constructor(options = {}) {
        super({
            ...options,
            name: 'marstek-local',
        });

        this.socket = null;
        this.pollTimer = null;
        this.requestId = 1;

        this.on('ready', this.onReady.bind(this));
        this.on('stateChange', this.onStateChange.bind(this));
        this.on('unload', this.onUnload.bind(this));
    }

    async onReady() {
        const ip = this.config.ip || '192.168.178.122';
        const port = Number(this.config.port || 30000);
        const pollInterval = Math.max(5, Number(this.config.pollInterval || 60));

        this.log.info(`Starting Marstek adapter (${ip}:${port}), poll every ${pollInterval}s`);

        await this.createStates();
        await this.subscribeStatesAsync('info.mode');
        await this.setStateAsync('info.connection', false, true);

        this.socket = dgram.createSocket('udp4');

        this.socket.on('error', async err => {
            this.log.error(`UDP error: ${err.message}`);
            await this.setStateAsync('info.connection', false, true);
        });

        this.socket.on('message', async msg => {
            await this.handleMessage(msg);
        });

        this.socket.bind(port, async () => {
            const address = this.socket.address();
            this.log.info(`UDP socket listening on ${address.address}:${address.port}`);

            await this.pollAll();

            this.pollTimer = this.setInterval(async () => {
                await this.pollAll();
            }, pollInterval * 1000);
        });
    }

    async createStates() {
        const definitions = {

            'info.connection': {
                name: 'Connection',
                type: 'boolean',
                role: 'indicator.connected',
                read: true,
                write: false,
                def: false,
            },

            'info.lastUpdate': {
                name: 'Last update',
                type: 'string',
                role: 'text',
                read: true,
                write: false,
                def: '',
            },

            'info.mode': {
                name: 'Operation mode',
                type: 'string',
                role: 'level',
                read: true,
                write: true,
                def: 'Auto',
                states: {
                    Auto: 'Auto',
                    AI: 'AI',
                    Manual: 'Manual',
                    Passive: 'Passive',
                },
            },

            'device.source': {
                name: 'Device source',
                type: 'string',
                role: 'text',
                read: true,
                write: false,
                def: '',
            },

            'battery.soc': {
                name: 'Battery SOC',
                type: 'number',
                role: 'value.battery',
                unit: '%',
                read: true,
                write: false,
                def: 0,
            },

            'battery.temperature': {
                name: 'Battery temperature',
                type: 'number',
                role: 'value.temperature',
                unit: '°C',
                read: true,
                write: false,
                def: 0,
            },

            'battery.capacity': {
                name: 'Battery capacity',
                type: 'number',
                role: 'value',
                unit: 'Wh',
                read: true,
                write: false,
                def: 0,
            },

            'battery.rated_capacity': {
                name: 'Battery rated capacity',
                type: 'number',
                role: 'value',
                unit: 'Wh',
                read: true,
                write: false,
                def: 0,
            },

            'battery.charge_allowed': {
                name: 'Charge allowed',
                type: 'boolean',
                role: 'indicator',
                read: true,
                write: false,
                def: false,
            },

            'battery.discharge_allowed': {
                name: 'Discharge allowed',
                type: 'boolean',
                role: 'indicator',
                read: true,
                write: false,
                def: false,
            },

            'battery.voltage': {
                name: 'Battery voltage',
                type: 'number',
                role: 'value.voltage',
                unit: 'V',
                read: true,
                write: false,
                def: 0,
            },

            'battery.current_raw': {
                name: 'Battery power',
                type: 'number',
                role: 'value.power',
                unit: 'W',
                read: true,
                write: false,
                def: 0,
            },

            'pv.power': {
                name: 'PV power',
                type: 'number',
                role: 'value.power',
                unit: 'W',
                read: true,
                write: false,
                def: 0,
            },

            'pv.voltage': {
                name: 'PV voltage',
                type: 'number',
                role: 'value.voltage',
                unit: 'V',
                read: true,
                write: false,
                def: 0,
            },

            'pv.current': {
                name: 'PV current',
                type: 'number',
                role: 'value.current',
                unit: 'A',
                read: true,
                write: false,
                def: 0,
            },

            'energy.bat_power': {
                name: 'Battery power',
                type: 'number',
                role: 'value.power',
                unit: 'W',
                read: true,
                write: false,
                def: 0,
            },

            'energy.pv_power': {
                name: 'Energy PV power',
                type: 'number',
                role: 'value.power',
                unit: 'W',
                read: true,
                write: false,
                def: 0,
            },

            'energy.ongrid_power': {
                name: 'On-grid power',
                type: 'number',
                role: 'value.power',
                unit: 'W',
                read: true,
                write: false,
                def: 0,
            },

            'energy.offgrid_power': {
                name: 'Off-grid power',
                type: 'number',
                role: 'value.power',
                unit: 'W',
                read: true,
                write: false,
                def: 0,
            },

            'energy.total_pv_energy': {
                name: 'Total PV energy',
                type: 'number',
                role: 'value',
                unit: 'Wh',
                read: true,
                write: false,
                def: 0,
            },

            'energy.total_grid_output_energy': {
                name: 'Total grid output energy',
                type: 'number',
                role: 'value',
                unit: 'Wh',
                read: true,
                write: false,
                def: 0,
            },

            'energy.total_grid_input_energy': {
                name: 'Total grid input energy',
                type: 'number',
                role: 'value',
                unit: 'Wh',
                read: true,
                write: false,
                def: 0,
            },

            'energy.total_load_energy': {
                name: 'Total load energy',
                type: 'number',
                role: 'value',
                unit: 'Wh',
                read: true,
                write: false,
                def: 0,
            },
        };

        for (const [id, common] of Object.entries(definitions)) {
            await this.setObjectNotExistsAsync(id, {
                type: 'state',
                common,
                native: {},
            });
        }
    }

    async onStateChange(id, state) {

        if (!state || state.ack) return;

        if (!id.endsWith('info.mode')) return;

        const mode = String(state.val);

        if (!['Auto', 'AI', 'Manual', 'Passive'].includes(mode)) {
            this.log.warn(`Unsupported mode requested: ${mode}`);
            return;
        }

        this.log.info(`Setting device mode to ${mode}`);

        try {

            const config = { mode };

            if (mode === 'Auto') config.auto_cfg = { enable: 1 };
            if (mode === 'AI') config.ai_cfg = { enable: 1 };

            if (mode === 'Manual') {
                config.manual_cfg = {
                    time_num: 0,
                    start_time: '00:00',
                    end_time: '23:59',
                    week_set: 127,
                    power: 100,
                    enable: 1,
                };
            }

            if (mode === 'Passive') {
                config.passive_cfg = {
                    power: 100,
                    cd_time: 300,
                };
            }

            await this.sendCommand('ES.SetMode', { id: 0, config });

            await this.setStateAsync('info.mode', mode, true);

        } catch (err) {
            this.log.error(`Failed to set mode ${mode}: ${err.message}`);
        }
    }

    async pollAll() {

        try {

            await this.sendCommand('Bat.GetStatus', { id: 0 });
            await this.wait(150);

            await this.sendCommand('PV.GetStatus', { id: 0 });
            await this.wait(150);

            await this.sendCommand('ES.GetStatus', { id: 0 });
            await this.wait(150);

            await this.sendCommand('ES.GetMode', { id: 0 });

        } catch (err) {
            this.log.error(`Poll error: ${err.message}`);
            await this.setStateAsync('info.connection', false, true);
        }
    }

    sendCommand(method, params) {

        return new Promise((resolve, reject) => {

            const ip = this.config.ip || '192.168.178.122';
            const port = Number(this.config.port || 30000);

            const payload = {
                id: this.requestId++,
                method,
                params,
            };

            const msg = Buffer.from(JSON.stringify(payload));

            this.socket.send(msg, port, ip, err => {
                if (err) reject(err);
                else resolve();
            });
        });
    }

    async handleMessage(msg) {

        try {

            const data = JSON.parse(msg.toString());

            await this.setStateAsync('info.connection', true, true);
            await this.setStateAsync('info.lastUpdate', new Date().toISOString(), true);

            const r = data.result;
            if (!r) return;

            if (r.soc !== undefined)
                await this.setStateAsync('battery.soc', Number(r.soc), true);

            if (r.bat_temp !== undefined)
                await this.setStateAsync('battery.temperature', Number(r.bat_temp), true);

            if (r.bat_capacity !== undefined)
                await this.setStateAsync('battery.capacity', Number(r.bat_capacity) * 10, true);

            if (r.rated_capacity !== undefined)
                await this.setStateAsync('battery.rated_capacity', Number(r.rated_capacity), true);

            if (r.charg_flag !== undefined)
                await this.setStateAsync('battery.charge_allowed', !!r.charg_flag, true);

            if (r.dischrg_flag !== undefined)
                await this.setStateAsync('battery.discharge_allowed', !!r.dischrg_flag, true);

            if (r.bat_voltage !== undefined)
                await this.setStateAsync('battery.voltage', Number(r.bat_voltage) / 100, true);

            if (r.bat_current !== undefined) {

                let power = Number(r.bat_current);

                if (power >= 65000)
                    power = power - 65000;

                await this.setStateAsync('battery.current_raw', power, true);
            }

            if (r.mode !== undefined)
                await this.setStateAsync('info.mode', String(r.mode), true);

        } catch (err) {

            this.log.warn(`Invalid JSON: ${err.message}`);

        }
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    onUnload(callback) {

        try {

            if (this.pollTimer) {
                this.clearInterval(this.pollTimer);
                this.pollTimer = null;
            }

            if (this.socket) {
                this.socket.close();
                this.socket = null;
            }

            callback();

        } catch {
            callback();
        }
    }
}

if (require.main !== module) {
    module.exports = options => new MarstekLocal(options);
} else {
    new MarstekLocal();
}