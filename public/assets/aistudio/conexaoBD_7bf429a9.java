/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloConnection;

import java.sql.*;
import javax.swing.JOptionPane;

public class conexaoBD {
     public  Statement stm;
     public  ResultSet rs;
     private final String driver = "org.postgresql.Driver";
     private final String caminho = "jdbc:postgresql://localhost:5432/projetoclinica";
     private final String usuario = "postgres";
     private final String senha = "W12c10n09";

    public  Connection con;
     
     public void conexao(){
         try {
             System.setProperty("jdbc.Drivers", driver);
             con = DriverManager.getConnection(caminho, usuario, senha);
             //JOptionPane.showMessageDialog(null, "Conectado com Sucesso \n Bem Vindo !!");
         } catch (SQLException ex) {
             JOptionPane.showMessageDialog(null,"Erro de Conexão tente novamente: \n"  +ex.getMessage());
         }
     }
     public void executaSql(String sql){
         try {
             stm = con.createStatement(rs.TYPE_SCROLL_INSENSITIVE,rs.CONCUR_READ_ONLY);
             rs = stm.executeQuery(sql);
         } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"Erro SQL DAO medico: \n"  +ex.getMessage());
         }
     
     }
     public void desconecta(){
         try {
             con.close();
             //JOptionPane.showMessageDialog(null, "Desconectado com Sucesso\n Ate a Proxima !!!");
         } catch (SQLException ex) {
             JOptionPane.showMessageDialog(null,"Erro ao fechar conexão com BD \n"+ex.getMessage());
                     
                     
         }
         
     }
    
}