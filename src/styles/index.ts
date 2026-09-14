// Единственный вход, который тянет CSS: шрифты, токены плюс стили всех компонентов.
// Фреймворковые входы стили не импортируют, поэтому dist/styles.css один на пакет,
// сколько бы адаптеров (react, vue, …) в нём ни жило.
import './fonts.scss';
import './tokens.css';
import './layout.scss';
import './animations.scss';
import './scrollbars.scss';
import '../core/ActionSheet/styles.scss';
import '../core/Avatar/styles.scss';
import '../core/Badge/styles.scss';
import '../core/Banner/styles.scss';
import '../core/Button/styles.scss';
import '../core/Calendar/styles.scss';
import '../core/Card/styles.scss';
import '../core/Checkbox/styles.scss';
import '../core/ClickableCard/styles.scss';
import '../core/Chip/styles.scss';
import '../core/Drawer/styles.scss';
import '../core/FieldButton/styles.scss';
import '../core/InlineEdit/styles.scss';
import '../core/Input/styles.scss';
import '../core/KeyChip/styles.scss';
import '../core/Menu/styles.scss';
import '../core/Modal/styles.scss';
import '../core/Popover/styles.scss';
import '../core/Popup/styles.scss';
import '../core/Radio/styles.scss';
import '../core/Select/styles.scss';
import '../core/Separator/styles.scss';
import '../core/Skeleton/styles.scss';
import '../core/Spinner/styles.scss';
import '../core/Switch/styles.scss';
import '../core/Table/styles.scss';
import '../core/Tabs/styles.scss';
import '../core/Text/styles.scss';
import '../core/Textarea/styles.scss';
import '../core/Toast/styles.scss';
