import * as migration_20261016_132509_initial from './20261016_132509_initial';
import * as migration_20261022_144915_magazin from './20261022_144915_magazin';
import * as migration_20261104_225908_procedures from './20261104_225908_procedures';
import * as migration_20261112_144334_product_texts from './20261112_144334_product_texts';
import * as migration_20261123_004929_sales from './20261123_004929_sales';
import * as migration_20261130_142531_article_image_position from './20261130_142531_article_image_position';
import * as migration_20261130_145344_product_main_description from './20261130_145344_product_main_description';
import * as migration_20261130_211208_pages_microsites from './20261130_211208_pages_microsites';
import * as migration_20261130_213247_procedure_cta_href from './20261130_213247_procedure_cta_href';
import * as migration_20261130_214448_procedure_microsite_sections from './20261130_214448_procedure_microsite_sections';
import * as migration_20261202_094538_home_actions_videos from './20261202_094538_home_actions_videos';
import * as migration_20261202_134643_home_actions_badge from './20261202_134643_home_actions_badge';
import * as migration_20261204_130336_home_magazine from './20261204_130336_home_magazine';
import * as migration_20261205_134447_procedure_subtitle from './20261205_134447_procedure_subtitle';
import * as migration_20261205_161717_procedure_card_portrait_selected_products from './20261205_161717_procedure_card_portrait_selected_products';
import * as migration_20261205_162915_procedure_category_subtitle from './20261205_162915_procedure_category_subtitle';
import * as migration_20261205_164207_procedure_price_groups from './20261205_164207_procedure_price_groups';
import * as migration_20261205_170353_procedure_price_products from './20261205_170353_procedure_price_products';
import * as migration_20261205_184220_procedure_details from './20261205_184220_procedure_details';

export const migrations = [
  {
    up: migration_20261016_132509_initial.up,
    down: migration_20261016_132509_initial.down,
    name: '20261016_132509_initial',
  },
  {
    up: migration_20261022_144915_magazin.up,
    down: migration_20261022_144915_magazin.down,
    name: '20261022_144915_magazin',
  },
  {
    up: migration_20261104_225908_procedures.up,
    down: migration_20261104_225908_procedures.down,
    name: '20261104_225908_procedures',
  },
  {
    up: migration_20261112_144334_product_texts.up,
    down: migration_20261112_144334_product_texts.down,
    name: '20261112_144334_product_texts',
  },
  {
    up: migration_20261123_004929_sales.up,
    down: migration_20261123_004929_sales.down,
    name: '20261123_004929_sales',
  },
  {
    up: migration_20261130_142531_article_image_position.up,
    down: migration_20261130_142531_article_image_position.down,
    name: '20261130_142531_article_image_position',
  },
  {
    up: migration_20261130_145344_product_main_description.up,
    down: migration_20261130_145344_product_main_description.down,
    name: '20261130_145344_product_main_description',
  },
  {
    up: migration_20261130_211208_pages_microsites.up,
    down: migration_20261130_211208_pages_microsites.down,
    name: '20261130_211208_pages_microsites',
  },
  {
    up: migration_20261130_213247_procedure_cta_href.up,
    down: migration_20261130_213247_procedure_cta_href.down,
    name: '20261130_213247_procedure_cta_href',
  },
  {
    up: migration_20261130_214448_procedure_microsite_sections.up,
    down: migration_20261130_214448_procedure_microsite_sections.down,
    name: '20261130_214448_procedure_microsite_sections',
  },
  {
    up: migration_20261202_094538_home_actions_videos.up,
    down: migration_20261202_094538_home_actions_videos.down,
    name: '20261202_094538_home_actions_videos',
  },
  {
    up: migration_20261202_134643_home_actions_badge.up,
    down: migration_20261202_134643_home_actions_badge.down,
    name: '20261202_134643_home_actions_badge',
  },
  {
    up: migration_20261204_130336_home_magazine.up,
    down: migration_20261204_130336_home_magazine.down,
    name: '20261204_130336_home_magazine',
  },
  {
    up: migration_20261205_134447_procedure_subtitle.up,
    down: migration_20261205_134447_procedure_subtitle.down,
    name: '20261205_134447_procedure_subtitle',
  },
  {
    up: migration_20261205_161717_procedure_card_portrait_selected_products.up,
    down: migration_20261205_161717_procedure_card_portrait_selected_products.down,
    name: '20261205_161717_procedure_card_portrait_selected_products',
  },
  {
    up: migration_20261205_162915_procedure_category_subtitle.up,
    down: migration_20261205_162915_procedure_category_subtitle.down,
    name: '20261205_162915_procedure_category_subtitle',
  },
  {
    up: migration_20261205_164207_procedure_price_groups.up,
    down: migration_20261205_164207_procedure_price_groups.down,
    name: '20261205_164207_procedure_price_groups',
  },
  {
    up: migration_20261205_170353_procedure_price_products.up,
    down: migration_20261205_170353_procedure_price_products.down,
    name: '20261205_170353_procedure_price_products',
  },
  {
    up: migration_20261205_184220_procedure_details.up,
    down: migration_20261205_184220_procedure_details.down,
    name: '20261205_184220_procedure_details'
  },
];
