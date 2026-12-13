import { Database } from './Database.js';

/** Serves files from a JSON object that maps file paths to their text. */
export class EngineHttp {
    constructor(files) {
        this.files = files;
    }

    static async load(url) {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`failed to load ${url}: ${response.status}`);
        }
        return new EngineHttp(await response.json());
    }

    has(name) {
        return Object.hasOwn(this.files, name);
    }

    get(name) {
        return this.files[name];
    }
}

export class DatabaseHttp extends Database {
    static async load(url) {
        return new DatabaseHttp(await EngineHttp.load(url));
    }
}
