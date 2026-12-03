import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TextInput,
    TouchableOpacity,
    Keyboard,
    Share,
} from 'react-native';
import { Alert } from '../components/AppAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OptionPicker from '../components/OptionPicker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../theme/theme';
import { searchWells } from '../services/database';
import {
    PIPES,
    pipeDisplay,
    OPERATIONS,
    computeVolume,
    formatNumber,
    formatDiameter,
} from '../services/volume';

const CalculatorScreen = () => {
    const [wellName, setWellName] = useState('');
    const [distance, setDistance] = useState('');
    const [selectedPipe, setSelectedPipe] = useState('2');
    const [selectedOperation, setSelectedOperation] = useState('1');
    const [saved, setSaved] = useState(false);
    const [keyboardOpen, setKeyboardOpen] = useState(false);

    const [suggestions, setSuggestions] = useState([]);
    const searchId = useRef(0);

    // Esconde o painel de resultado enquanto o teclado está aberto
    useEffect(() => {
        const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
        const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
        return () => {
            show.remove();
            hide.remove();
        };
    }, []);

    // Volume recalculado a cada mudança de distância/tubo
    const volume = useMemo(() => computeVolume(distance, selectedPipe), [distance, selectedPipe]);

    const handleWellNameChange = async (text) => {
        setWellName(text);
        setSaved(false);
        const query = text.trim();
        const currentSearch = ++searchId.current;

        if (query.length < 2) {
            setSuggestions([]);
            return;
        }
        try {
            const found = await searchWells(query);
            if (currentSearch !== searchId.current) return; // resposta antiga, ignora
            const unique = found
                .filter((item, index, self) => index === self.findIndex((t) => t.de === item.de))
                .slice(0, 6);
            setSuggestions(unique);
        } catch (error) {
            console.error('Erro ao buscar poços:', error);
            setSuggestions([]);
        }
    };

    const selectWell = (well) => {
        searchId.current++;
        setWellName(well.de);
        setSuggestions([]);
        if (well.comp) setDistance(String(well.comp));
        setSaved(false);
        Keyboard.dismiss();
    };

    const summary = volume
        ? `${wellName || 'Poço'} · ${distance} m · tubo ${pipeDisplay(PIPES[selectedPipe])}`
        : 'Informe uma distância maior que zero';

    const saveCalculation = async () => {
        if (!volume) return;
        if (!wellName.trim()) {
            Alert.alert('Poço obrigatório', 'Informe o nome do poço para salvar no histórico.');
            return;
        }
        try {
            const entry = {
                id: Date.now().toString() + Math.random().toString(36).slice(2, 11),
                wellName: wellName.trim(),
                distance: volume.distance,
                pipeType: PIPES[selectedPipe].name,
                operationType: OPERATIONS[selectedOperation],
                volumeLiters: Math.round(volume.liters * 100) / 100,
                volumeBBL: Math.round(volume.barrels * 100) / 100,
                date: new Date().toLocaleString('pt-BR'),
            };
            const json = await AsyncStorage.getItem('calculations');
            const list = json ? JSON.parse(json) : [];
            list.unshift(entry);
            await AsyncStorage.setItem('calculations', JSON.stringify(list.slice(0, 50)));
            setSaved(true);
        } catch (error) {
            console.error('Erro ao salvar cálculo:', error);
            Alert.alert('Erro', 'Não foi possível salvar o cálculo no histórico.');
        }
    };

    const shareResult = async () => {
        if (!volume) return;
        try {
            await Share.share({
                message:
                    `Poço: ${wellName || '-'}\n` +
                    `Operação: ${OPERATIONS[selectedOperation]}\n` +
                    `Tubo: ${PIPES[selectedPipe].name} · ${distance} m\n` +
                    `Volume: ${formatNumber(volume.liters)} L (${formatNumber(volume.barrels)} bbl)`,
            });
        } catch (error) {
            console.error('Erro ao compartilhar:', error);
        }
    };

    const clearFields = () => {
        searchId.current++;
        setWellName('');
        setDistance('');
        setSuggestions([]);
        setSaved(false);
    };

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <View style={styles.logoMark}>
                    <Ionicons name="water" size={22} color="#fff" />
                </View>
                <View style={styles.headerText}>
                    <Text style={styles.title}>Calcular volume</Text>
                    <Text style={styles.subtitle}>Operações em poços</Text>
                </View>
                <TouchableOpacity
                    onPress={clearFields}
                    accessibilityRole="button"
                    accessibilityLabel="Limpar campos"
                    style={styles.clearBtn}
                >
                    <Ionicons name="refresh" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.form}
                keyboardShouldPersistTaps="handled"
            >
                {/* Poço */}
                <View style={[styles.field, styles.fieldRaised]}>
                    <Text style={styles.label}>Poço</Text>
                    <View style={styles.inputRow}>
                        <Ionicons name="search" size={18} color={COLORS.textSecondary} />
                        <TextInput
                            style={styles.inputFlex}
                            placeholder="Buscar poço, ex.: PIR-01"
                            placeholderTextColor={COLORS.placeholder}
                            value={wellName}
                            onChangeText={handleWellNameChange}
                            autoCapitalize="characters"
                            autoCorrect={false}
                        />
                    </View>
                    {suggestions.length > 0 && (
                        <View style={styles.suggestions}>
                            {suggestions.map((item, index) => (
                                <TouchableOpacity
                                    key={`${item.de}-${index}`}
                                    style={[
                                        styles.suggestionItem,
                                        index === suggestions.length - 1 && styles.suggestionLast,
                                    ]}
                                    onPress={() => selectWell(item)}
                                >
                                    <View style={styles.flex1}>
                                        <Text style={styles.suggestionName}>{item.de}</Text>
                                        <Text style={styles.suggestionMeta}>
                                            Para {item.para} · {formatDiameter(item.diam)}″
                                        </Text>
                                    </View>
                                    <Text style={styles.suggestionComp}>{item.comp} m</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                {/* Distância */}
                <View style={styles.field}>
                    <Text style={styles.label}>Distância</Text>
                    <View style={styles.inputRow}>
                        <TextInput
                            style={styles.inputFlex}
                            placeholder="0"
                            placeholderTextColor={COLORS.placeholder}
                            keyboardType="decimal-pad"
                            value={distance}
                            onChangeText={(t) => {
                                setDistance(t);
                                setSaved(false);
                            }}
                        />
                        <Text style={styles.suffix}>metros</Text>
                    </View>
                </View>

                {/* Diâmetro */}
                <View style={styles.field}>
                    <Text style={styles.label}>Diâmetro do tubo</Text>
                    <View style={styles.chips}>
                        {Object.entries(PIPES).map(([id, pipe]) => {
                            const active = selectedPipe === id;
                            return (
                                <TouchableOpacity
                                    key={id}
                                    style={[styles.chip, active && styles.chipActive]}
                                    onPress={() => {
                                        setSelectedPipe(id);
                                        setSaved(false);
                                    }}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: active }}
                                >
                                    <Text style={[styles.chipTitle, active && styles.chipTitleActive]}>
                                        {pipeDisplay(pipe)}
                                    </Text>
                                    <Text style={[styles.chipSub, active && styles.chipSubActive]}>
                                        {String(pipe.constant).replace('.', ',')} L/m
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* Operação */}
                <View style={styles.field}>
                    <Text style={styles.label}>Tipo de operação</Text>
                    <OptionPicker
                        title="Tipo de operação"
                        placeholder="Selecione um serviço"
                        value={selectedOperation}
                        options={Object.entries(OPERATIONS).map(([id, name]) => ({ value: id, label: name }))}
                        onChange={(v) => {
                            setSelectedOperation(v);
                            setSaved(false);
                        }}
                    />
                </View>
            </ScrollView>

            {!keyboardOpen && (
                <View style={styles.sheet}>
                    <Text style={styles.sheetKicker}>VOLUME CALCULADO · ATUALIZA AO DIGITAR</Text>
                    <View style={styles.sheetValues}>
                        <View style={styles.flex1}>
                            <Text style={styles.bigValue}>{volume ? formatNumber(volume.liters) : '—'}</Text>
                            <Text style={styles.bigUnit}>litros</Text>
                        </View>
                        <View style={styles.sheetDivider} />
                        <View style={styles.flex1}>
                            <Text style={styles.bigValue}>{volume ? formatNumber(volume.barrels) : '—'}</Text>
                            <Text style={styles.bigUnit}>barris</Text>
                        </View>
                    </View>
                    <Text style={styles.sheetSummary}>{summary}</Text>
                    <View style={styles.sheetActions}>
                        <TouchableOpacity
                            style={[styles.saveBtn, !volume && styles.btnDisabled]}
                            onPress={saveCalculation}
                            disabled={!volume}
                            accessibilityRole="button"
                        >
                            <Ionicons
                                name={saved ? 'checkmark-circle' : 'save-outline'}
                                size={20}
                                color={COLORS.navy}
                            />
                            <Text style={styles.saveText}>
                                {saved ? 'Salvo no histórico' : 'Salvar no histórico'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.shareBtn, !volume && styles.btnDisabled]}
                            onPress={shareResult}
                            disabled={!volume}
                            accessibilityRole="button"
                            accessibilityLabel="Compartilhar resultado"
                        >
                            <Ionicons name="share-social-outline" size={20} color="#fff" />
                            <Text style={styles.shareText}>Compartilhar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    flex1: { flex: 1 },
    screen: { flex: 1, backgroundColor: COLORS.background },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.lg - 4,
        paddingTop: SPACING.md,
        paddingBottom: SPACING.sm,
        gap: 12,
    },
    logoMark: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerText: { flex: 1 },
    title: { fontSize: 20, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: 13, color: COLORS.textSecondary },
    clearBtn: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    form: {
        paddingHorizontal: SPACING.lg - 4,
        paddingTop: 4,
        paddingBottom: SPACING.lg,
        gap: 18,
    },
    field: { gap: 6 },
    fieldRaised: { zIndex: 10 },
    label: { fontSize: 13, fontWeight: '600', color: COLORS.text },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 48,
        borderWidth: 1,
        borderColor: COLORS.fieldBorder,
        borderRadius: 12,
        backgroundColor: COLORS.surface,
        paddingHorizontal: 14,
        gap: 10,
    },
    inputFlex: { flex: 1, fontSize: 16, color: COLORS.text, paddingVertical: 0 },
    suffix: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
    suggestions: {
        position: 'absolute',
        top: 80,
        left: 0,
        right: 0,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.fieldBorder,
        borderRadius: 12,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#0F2350',
        shadowOpacity: 0.14,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 8 },
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 48,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
        gap: 12,
    },
    suggestionLast: { borderBottomWidth: 0 },
    suggestionName: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
    suggestionMeta: { fontSize: 12, color: COLORS.textSecondary },
    suggestionComp: { fontSize: 13, fontWeight: '600', color: COLORS.text },
    // Grade 2×2: cada opção ocupa metade da largura, com área de toque grande
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: {
        flexBasis: '47%',
        flexGrow: 1,
        minHeight: 72,
        paddingVertical: 10,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.fieldBorder,
        borderRadius: 12,
        backgroundColor: COLORS.surface,
    },
    chipActive: { borderWidth: 2, borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
    chipTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
    chipTitleActive: { fontWeight: '700', color: COLORS.navy },
    chipSub: { fontSize: 13, marginTop: 2, color: COLORS.textSecondary },
    chipSubActive: { color: COLORS.navy },
    sheet: {
        backgroundColor: COLORS.navy,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        paddingHorizontal: SPACING.lg - 4,
        paddingTop: 18,
        paddingBottom: 16,
        gap: 12,
    },
    sheetKicker: { fontSize: 11, fontWeight: '600', letterSpacing: 0.9, color: '#C7D8F5' },
    sheetValues: { flexDirection: 'row', alignItems: 'flex-end' },
    sheetDivider: {
        width: 1,
        alignSelf: 'stretch',
        backgroundColor: 'rgba(255,255,255,0.25)',
        marginHorizontal: 16,
    },
    bigValue: { fontSize: 34, lineHeight: 38, fontWeight: '700', color: '#fff' },
    bigUnit: { fontSize: 13, color: '#DCE7FA' },
    sheetSummary: { fontSize: 12, color: '#DCE7FA' },
    sheetActions: { flexDirection: 'row', gap: 8 },
    saveBtn: {
        flex: 1.4,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#fff',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    saveText: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
    shareBtn: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.7)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    shareText: { fontSize: 15, fontWeight: '600', color: '#fff' },
    btnDisabled: { opacity: 0.5 },
});

export default CalculatorScreen;
