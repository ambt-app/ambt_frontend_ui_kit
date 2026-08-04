// Единственный вход, который тянет CSS: токены плюс стили всех компонентов.
// Фреймворковые входы стили не импортируют, поэтому dist/styles.css один на пакет,
// сколько бы адаптеров (react, vue, …) в нём ни жило.
import './tokens.scss';
import '../core/Badge/styles.scss';
import '../core/Button/styles.scss';
import '../core/Card/styles.scss';
import '../core/Input/styles.scss';
import '../core/MobileHeader/styles.scss';
