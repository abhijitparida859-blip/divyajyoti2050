// Acharya Studio opened from Settings: the same screen and the same saved details as in Kundali Milan.
import React from 'react';
import { useI18n } from '../../localization/i18n';
import { entitlementService, type AcharyaBranding } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { MILAN_COVER_PALETTES } from '../milan/MilanPdfCover';
import { AcharyaStudioScreen } from './AcharyaStudioScreen';

const AcharyaFromAccount: React.FC<{ onClose: () => void; onMilan: () => void }> = ({ onClose, onMilan }) => {
  const { language } = useI18n();
  const commerce = useCommerce();
  return (
    <AcharyaStudioScreen
      language={language}
      brand={commerce.acharyaBranding}
      onBrand={(patch: Partial<AcharyaBranding>) => entitlementService.updateAcharyaBranding(patch)
      }
      palette={MILAN_COVER_PALETTES.sindoor_gold}
      onBook={() => undefined}
      onFillCouple={onMilan}
      onClose={onClose}
    />
  );
};

export default AcharyaFromAccount;
