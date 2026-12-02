import React, { useState, useEffect, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS } from '../theme/theme';

// API compatível com Alert.alert(title, message, buttons, options)
// Uso: import { Alert } from '../components/AppAlert';
let present = null;

export const Alert = {
  alert(title, message, buttons, options) {
    if (present) {
      present({ title, message, buttons, options });
    }
  },
};

// Define o ícone/cor conforme o tipo (explícito ou deduzido do título)
function resolveTone(title = '', buttons = []) {
  const t = String(title).toLowerCase();
  if (buttons.some(b => b.style === 'destructive')) {
    return { icon: 'warning', color: COLORS.error, bg: '#FDECEA' };
  }
  if (/erro|falha|inválid|invalid/.test(t)) {
    return { icon: 'close-circle', color: COLORS.error, bg: '#FDECEA' };
  }
  if (/sucesso|salvo|cadastrado|conclu/.test(t)) {
    return { icon: 'checkmark-circle', color: COLORS.success, bg: '#E8F5E9' };
  }
  if (/obrigat|atenção|aviso|confirm/.test(t)) {
    return { icon: 'alert-circle', color: COLORS.secondary, bg: '#FFF3E0' };
  }
  return { icon: 'information-circle', color: COLORS.primary, bg: COLORS.primarySoft };
}

export function AppAlertHost() {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    present = setConfig;
    return () => {
      present = null;
    };
  }, []);

  const close = useCallback(() => setConfig(null), []);

  if (!config) return null;

  const buttons = config.buttons && config.buttons.length ? config.buttons : [{ text: 'OK' }];
  const tone = resolveTone(config.title, buttons);
  const cancelable = config.options?.cancelable !== false;

  const handlePress = btn => {
    close();
    if (btn.onPress) btn.onPress();
  };

  // 3+ botões ou textos longos: empilha na vertical
  const stacked = buttons.length > 2;

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={cancelable ? close : undefined}>
      <Pressable style={styles.backdrop} onPress={cancelable ? close : undefined}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={[styles.iconWrap, { backgroundColor: tone.bg }]}>
            <Ionicons name={tone.icon} size={34} color={tone.color} />
          </View>
          {!!config.title && <Text style={styles.title}>{config.title}</Text>}
          {!!config.message && <Text style={styles.message}>{config.message}</Text>}

          <View style={[styles.actions, stacked && styles.actionsStacked]}>
            {buttons.map((btn, i) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';
              const isPrimary = !isCancel && (i === buttons.length - 1 || isDestructive);
              const bg = isDestructive ? COLORS.error : isPrimary ? COLORS.primary : COLORS.primarySoft;
              const fg = isPrimary || isDestructive ? '#FFFFFF' : COLORS.navy;
              return (
                <TouchableOpacity
                  key={`${btn.text}-${i}`}
                  activeOpacity={0.8}
                  onPress={() => handlePress(btn)}
                  style={[styles.btn, { backgroundColor: bg }, !stacked && { flex: 1 }]}
                >
                  <Text style={[styles.btnText, { color: fg }]}>{btn.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 25, 51, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md + 4,
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONTS.size.lg,
    fontWeight: FONTS.weight.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  message: {
    fontSize: FONTS.size.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.md,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
    alignSelf: 'stretch',
    marginTop: SPACING.xs,
  },
  actionsStacked: {
    flexDirection: 'column',
  },
  btn: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: FONTS.size.md,
    fontWeight: FONTS.weight.semiBold,
  },
});
