package com.vilka.api.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;

/**
 * Una conexión a PostgreSQL por cada rol de la base de datos (sql/06_dcl.sql).
 * Así cada parte de la API trabaja solo con los permisos de su rol, y lo que
 * el rol no tenga permitido lo rechaza PostgreSQL, no el código Java.
 *
 *   admin    -> vilka_admin    (principal: JPA, el CRUD de las 19 tablas)
 *   app      -> vilka_app      (tienda: catálogo, vendedores, realizar_pedido)
 *   reportes -> vilka_reportes (reportes: solo vistas, nunca tablas base)
 *   vendedor -> vilka_vendedor (panel del vendedor: sus ventas y ofertas, con RLS)
 *   inventario -> vilka_inventario (inventario: prendas y categorías)
 */
@Configuration
public class DataSourceConfig {

    // ---- admin (principal) -------------------------------------------

    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource")
    public DataSourceProperties adminProperties() {
        return new DataSourceProperties();
    }

    @Bean
    @Primary
    public DataSource dataSource(@Qualifier("adminProperties") DataSourceProperties props) {
        return crear(props, "admin", 5);
    }

    @Bean
    @Primary
    public JdbcTemplate jdbcTemplate(DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }

    // ---- app (tienda) --------------------------------------------------

    @Bean
    @ConfigurationProperties("vilka.datasource.app")
    public DataSourceProperties appProperties() {
        return new DataSourceProperties();
    }

    @Bean
    public DataSource appDataSource(@Qualifier("appProperties") DataSourceProperties props) {
        return crear(props, "app", 3);
    }

    @Bean
    public JdbcTemplate appJdbc(@Qualifier("appDataSource") DataSource ds) {
        return new JdbcTemplate(ds);
    }

    // ---- reportes (solo lectura) ----------------------------------------

    @Bean
    @ConfigurationProperties("vilka.datasource.reportes")
    public DataSourceProperties reportesProperties() {
        return new DataSourceProperties();
    }

    @Bean
    public DataSource reportesDataSource(@Qualifier("reportesProperties") DataSourceProperties props) {
        return crear(props, "reportes", 2);
    }

    @Bean
    public JdbcTemplate reportesJdbc(@Qualifier("reportesDataSource") DataSource ds) {
        return new JdbcTemplate(ds);
    }

    // ---- vendedor (panel del vendedor) ----------------------------------

    @Bean
    @ConfigurationProperties("vilka.datasource.vendedor")
    public DataSourceProperties vendedorProperties() {
        return new DataSourceProperties();
    }

    @Bean
    public DataSource vendedorDataSource(@Qualifier("vendedorProperties") DataSourceProperties props) {
        return crear(props, "vendedor", 3);
    }

    @Bean
    public JdbcTemplate vendedorJdbc(@Qualifier("vendedorDataSource") DataSource ds) {
        return new JdbcTemplate(ds);
    }

    // ---- inventario ------------------------------------------------------

    @Bean
    @ConfigurationProperties("vilka.datasource.inventario")
    public DataSourceProperties inventarioProperties() {
        return new DataSourceProperties();
    }

    @Bean
    public DataSource inventarioDataSource(@Qualifier("inventarioProperties") DataSourceProperties props) {
        return crear(props, "inventario", 2);
    }

    @Bean
    public JdbcTemplate inventarioJdbc(@Qualifier("inventarioDataSource") DataSource ds) {
        return new JdbcTemplate(ds);
    }

    // ---------------------------------------------------------------------

    private static HikariDataSource crear(DataSourceProperties props, String nombre, int maxConexiones) {
        HikariDataSource ds = props.initializeDataSourceBuilder().type(HikariDataSource.class).build();
        ds.setPoolName("vilka-" + nombre);
        ds.setMaximumPoolSize(maxConexiones);
        ds.setMinimumIdle(1);
        return ds;
    }
}
