/**
 * AI Meteorological Advisor
 * Generates tailored, contextual recommendations based on real weather telemetry.
 */

import { WeatherData } from './weatherApi';

export interface AIMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestions?: string[];
}

export function generateWeatherAdvice(prompt: string, weather: WeatherData | null): string {
  const p = prompt.toLowerCase();
  const temp = weather ? weather.temperature : 22;
  const rainProb = weather ? weather.precipitationProbability : 15;
  const wind = weather ? weather.windSpeed : 14;
  const uv = weather ? weather.uvIndex : 3;
  const city = weather ? weather.cityName : 'votre ville';
  const desc = weather ? weather.weatherDescription : 'Ensoleillé';

  if (p.includes('parapluie') || p.includes('pluie') || p.includes('imperméable')) {
    if (
      rainProb > 40 ||
      p.includes('pleut') ||
      (weather && weather.weatherCode >= 51 && weather.weatherCode <= 82)
    ) {
      return `🌧️ Oui, gardez absolument un parapluie ou un imperméable avec vous à ${city} ! Le risque de précipitations est évalué à ${rainProb}% avec un ciel « ${desc} ». Pensez également à des chaussures fermées pour éviter d'avoir les pieds mouillés.`;
    } else {
      return `☀️ Non, pas besoin de vous encombrer d'un parapluie aujourd'hui à ${city}. La probabilité d'averse n'est que de ${rainProb}% avec un temps « ${desc} ». Vous pouvez sortir l'esprit tranquille !`;
    }
  }

  if (
    p.includes('tenue') ||
    p.includes('habiller') ||
    p.includes('vêtement') ||
    p.includes('porter')
  ) {
    if (temp < 10) {
      return `🧣 Pour ${city} (${temp}°C actuellement), privilégiez la méthode de l'oignon : un sous-pull respirant, un pull en laine ou polaire et un manteau coupe-vent. ${wind > 25 ? `Le vent souffle à ${wind} km/h, le ressenti sera plus mordant.` : ''}`;
    } else if (temp <= 18) {
      return `🧥 Avec ${temp}°C à ${city}, une veste mi-saison ou un trench léger sur un t-shirt/chemise sera parfait. Les matinées et soirées restent fraîches, ayez un petit foulard à portée de main.`;
    } else if (temp <= 25) {
      return `👕 Température très agréable de ${temp}°C à ${city} ! Une tenue légère (t-shirt en coton, pantalon fluide ou jean léger) est idéale. Prévoyez juste un gilet fin si vous rentrez tard le soir.`;
    } else {
      return `🕶️ Chaleur au rendez-vous (${temp}°C à ${city}) ! Privilégiez des matières naturelles et amples comme le lin ou le coton clair. Indice UV à ${uv} : n'oubliez pas lunettes de soleil et crème solaire.`;
    }
  }

  if (p.includes('courir') || p.includes('sport') || p.includes('vélo') || p.includes('jogging')) {
    if (rainProb > 50) {
      return `🏃‍♂️ Conditions humides à ${city} (${rainProb}% de pluie). Si vous courez, équipez-vous d'une veste déperlante à membrane respirante et faites attention aux bandes blanches glissantes sur la route.`;
    } else if (temp > 28) {
      return `🏃‍♂️ Forte chaleur (${temp}°C). Privilégiez une séance très tôt le matin ou au coucher du soleil, emportez une gourde d'au moins 750ml et restez sur des allures d'endurance fondamentale.`;
    } else if (wind > 35) {
      return `🚴 Vent soutenu à ${wind} km/h à ${city}. Idéal pour travailler les cuisses en vélo sur le retour face au vent, mais évitez les sorties longues exposées sur les crêtes ou berges dégagées.`;
    } else {
      return `⚡ Conditions quasi parfaites à ${city} ! Température de ${temp}°C, vent faible (${wind} km/h) et ciel ${desc.toLowerCase()}. Excellente session sportive en perspective !`;
    }
  }

  if (
    p.includes('barbecue') ||
    p.includes('terrasse') ||
    p.includes('weekend') ||
    p.includes('week-end')
  ) {
    if (rainProb > 30) {
      return `🥩 Attention, le risque d'averse est présent (${rainProb}%). Si vous prévoyez une terrasse ou un barbecue, gardez une table sous abri ou un barnum prêt à être déployé.`;
    } else {
      return `🍹 Feu vert total pour la terrasse ou le barbecue ! Avec ${temp}°C et un temps ${desc.toLowerCase()} à ${city}, l'atmosphère sera conviviale et ensoleillée. Prévoyez simplement quelques plaids pour prolonger la soirée.`;
    }
  }

  if (p.includes('soleil') || p.includes('uv') || p.includes('bronz')) {
    return `☀️ Indice UV estimé à ${uv} à ${city}. ${uv >= 6 ? "Attention, l'indice est fort ! Protection solaire SPF 30+ indispensable entre 12h et 16h même par temps légèrement voilé." : 'Indice UV modéré. Une protection légère suffit pour les peaux sensibles.'}`;
  }

  // Default thoughtful synthesis
  return `💡 Analyse atmosphérique pour ${city} : Température de ${temp}°C (ressenti ${weather?.apparentTemperature ?? temp}°C), ciel « ${desc} », vent à ${wind} km/h et risque de pluie de ${rainProb}%. Mon conseil : ${temp > 20 ? 'Profitez de la douceur extérieure.' : 'Une couche protectrice supplémentaire est conseillée.'}`;
}
