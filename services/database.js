import * as SQLite from 'expo-sqlite';

// Abrir/criar banco de dados
let db;

// Função para inicializar o banco de dados
const initDB = async () => {
    if (!db) {
        db = await SQLite.openDatabaseAsync('calcvol.db');
    }
    return db;
};

// Inicializar banco de dados
export const initDatabase = async () => {
    try {
        const database = await initDB();

        // Criar tabela de poços
        await database.execAsync(`
            CREATE TABLE IF NOT EXISTS wells (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                de TEXT NOT NULL,
                para TEXT NOT NULL,
                diam INTEGER NOT NULL,
                comp REAL NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
        `);

        return database;
    } catch (error) {
        console.error('Erro ao criar tabelas:', error);
        throw error;
    }
};

// Inserir dados dos poços (seed data)
export const seedWellsData = async (wellsData) => {
    try {
        const database = await initDB();

        // Verificar se já existem dados
        const result = await database.getFirstAsync('SELECT COUNT(*) as count FROM wells;');
        const count = result.count;

        if (count === 0) {

            // Inserir dados dos poços
            for (const well of wellsData) {
                await database.runAsync(
                    'INSERT INTO wells (de, para, diam, comp) VALUES (?, ?, ?, ?);',
                    [well.de, well.para, well.diam, well.comp]
                );
            }

        }
    } catch (error) {
        console.error('Erro ao popular dados dos poços:', error);
        throw error;
    }
};

// Buscar todos os poços
export const getAllWells = async () => {
    try {
        const database = await initDB();
        const result = await database.getAllAsync('SELECT * FROM wells ORDER BY de;');
        return result;
    } catch (error) {
        console.error('Erro ao buscar todos os poços:', error);
        throw error;
    }
};

// Buscar poços por termo de busca
export const searchWells = async (searchTerm) => {
    try {
        const database = await initDB();
        const result = await database.getAllAsync(
            'SELECT * FROM wells WHERE de LIKE ? OR para LIKE ? ORDER BY de;',
            [`%${searchTerm}%`, `%${searchTerm}%`]
        );
        return result;
    } catch (error) {
        console.error('Erro ao buscar poços:', error);
        throw error;
    }
};

// Erro esperado: trecho de poço já cadastrado (não é falha do sistema)
export class DuplicateWellError extends Error {
    constructor(wellData) {
        super(`O trecho ${wellData.de} → ${wellData.para} (${wellData.diam}", ${wellData.comp} m) já está cadastrado.`);
        this.name = 'DuplicateWellError';
        this.code = 'DUPLICATE_WELL';
    }
}

// Adicionar um novo poço à base de dados
// Um mesmo poço (DE) pode ter vários trechos; só bloqueia o trecho idêntico
// (DE, PARA, diâmetro e comprimento iguais).
export const addWell = async (wellData) => {
    try {
        const database = await initDB();

        const existingWell = await database.getFirstAsync(
            'SELECT id FROM wells WHERE de = ? AND para = ? AND diam = ? AND comp = ?;',
            [wellData.de, wellData.para, wellData.diam, wellData.comp]
        );

        if (existingWell) {
            throw new DuplicateWellError(wellData);
        }

        const result = await database.runAsync(
            'INSERT INTO wells (de, para, diam, comp) VALUES (?, ?, ?, ?);',
            [wellData.de, wellData.para, wellData.diam, wellData.comp]
        );

        return result;
    } catch (error) {
        if (error.code !== 'DUPLICATE_WELL') {
            console.error('Erro ao adicionar poço:', error);
        }
        throw error;
    }
};
