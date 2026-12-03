// Regras de cálculo de volume, sem dependência de UI (fácil de testar).

// Capacidade em L/m = 0,50671 × ID² (ID em polegadas) = área da seção interna.
const LITERS_PER_METER_PER_IN2 = 0.50671;
const capacityFromId = (idInches) =>
    Math.round(idInches * idInches * LITERS_PER_METER_PER_IN2 * 1000) / 1000;

// Linha (line pipe) NPS 4" – API 5L / ASME B36.10, OD 4,500". ID = OD − 2 × parede.
const linePipe4 = (schedule, idInches) => ({
    label: `4 ${schedule}`,
    display: `4″ ${schedule}`,
    name: `Linha 4" ${schedule}`,
    constant: capacityFromId(idInches),
});

export const PIPES = {
    '1': { label: '2 3/8', name: 'Tubo (2 3/8)', constant: 2.019 }, // litros por metro
    '2': { label: '2 7/8', name: 'Tubo (2 7/8)', constant: 3.020 },
    '3': { label: '3 1/2', name: 'Tubo (3 1/2)', constant: 4.531 },
    '4': linePipe4('Sch 40', 4.026), // o mais usado em campo (linhas de produção/transferência)
};

// Texto curto para exibição: "2 3/8″" ou "4″ Sch 40".
export const pipeDisplay = (pipe) => pipe.display ?? `${pipe.label}″`;

export const OPERATIONS = {
    '1': 'Apoio a slickline',
    '2': 'Circulação no anular',
    '3': 'Deslocamento de Pig',
    '4': 'Deslocamento de Pig e térmica na linha de produção',
    '5': 'Desparafinação térmica na coluna',
    '6': 'Desparafinação térmica na linha de produção',
    '7': 'Injeção de químico na coluna',
    '8': 'Injeção de químico no anular',
    '9': 'Injeção de químico na linha de produção',
    '10': 'Injeção na coluna',
    '11': 'Injeção no anular',
    '12': 'Limpeza',
    '13': 'Limpeza de tanque',
    '14': 'Limpeza térmica',
    '15': 'Preenchimento de coluna',
    '16': 'Preenchimento de linha de produção',
    '17': 'Serviço cancelado',
    '18': 'Teste de estanqueidade',
    '19': 'Teste hidrostático',
};

export const LITERS_PER_BBL = 159;

// Aceita "1250", "1250.5" e "1250,5". Retorna null se inválido ou <= 0.
export const parseDistance = (text) => {
    const value = parseFloat(String(text).replace(',', '.'));
    return Number.isFinite(value) && value > 0 ? value : null;
};

export const computeVolume = (distanceText, pipeId) => {
    const distance = parseDistance(distanceText);
    const pipe = PIPES[pipeId];
    if (distance === null || !pipe) return null;
    const liters = distance * pipe.constant;
    return { distance, liters, barrels: liters / LITERS_PER_BBL };
};

export const formatNumber = (n) =>
    n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Diâmetro de tubo: "2 3/8" -> 2.375, "3 1/2" -> 3.5, "4" -> 4.
// (parseInt("2 3/8") dava 2 e perdia a fração.)
export const parseDiameter = (text) => {
    const parts = String(text).trim().split(/\s+/);
    let total = 0;
    for (const part of parts) {
        if (part.includes('/')) {
            const [num, den] = part.split('/').map(Number);
            if (!den) return NaN;
            total += num / den;
        } else {
            total += Number(part.replace(',', '.'));
        }
    }
    return total;
};

// 2.375 -> "2 3/8", 3.5 -> "3 1/2", 3 -> "3"
export const formatDiameter = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    const whole = Math.floor(n);
    const frac = n - whole;
    if (frac < 0.001) return String(whole);
    const eighths = Math.round(frac * 8);
    if (Math.abs(frac * 8 - eighths) < 0.02) {
        const g = eighths === 4 ? 4 : eighths % 2 === 0 ? 2 : 1;
        const fraction = `${eighths / g}/${8 / g}`;
        return whole ? `${whole} ${fraction}` : fraction;
    }
    return String(n);
};
