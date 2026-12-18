/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloDAO;

import ModeloBeans.BeansPacientes;
import ModeloConnection.conexaoBD;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import javax.swing.JOptionPane;

/**
 *
 * @author wgmnt
 */
public class DaoPacientes {
    BeansPacientes pac = new BeansPacientes();
    conexaoBD conex = new conexaoBD();
    

    public void salvar (BeansPacientes pac){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("insert into pacientes(pac_nome,pac_nomemae,pac_nomepai,pac_nasc,pac_cpf,pac_rg,pac_telres,pac_telcel,pac_cidade,pac_bairro,pac_rua,pac_num,pac_cep,pac_comp )values (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ");
            pst.setString(1, pac.getNome());
            pst.setString(2, pac.getNomemae());
            pst.setString(3, pac.getNomepai());
            pst.setString(4, pac.getDatnasc());
            pst.setString(5, pac.getCpf());
            pst.setString(6, pac.getRg());
            pst.setString(7, pac.getTelresidencial());
            pst.setString(8, pac.getTelcelular());
            pst.setString(9, pac.getCidade());
            pst.setString(10,pac.getBairro());
            pst.setString(11,pac.getRua());
            pst.setString(12,pac.getNumero());
            pst.setString(13,pac.getCep());
            pst.setString(14,pac.getComplemento());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Paciente Salvo ");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"Erro "+ex);
        }

        conex.desconecta();
      
}

 public void Alterar(BeansPacientes pac){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("update pacientes set pac_nome=?, pac_nomemae=?, pac_nomepai=?, pac_nasc=?, pac_cpf=?, pac_rg=?, pac_telres=?, pac_telcel=?, pac_cidade=?, pac_bairro=?, pac_rua=?, pac_num=?, pac_cep=?, pac_comp=? where pac_codigo=? "); 
            
            pst.setString(1, pac.getNome());
            pst.setString(2, pac.getNomemae());
            pst.setString(3, pac.getNomepai());
            pst.setString(4, pac.getDatnasc());
            pst.setString(5, pac.getCpf());
            pst.setString(6, pac.getRg());
            pst.setString(7, pac.getTelresidencial());
            pst.setString(8, pac.getTelcelular());
            pst.setString(9,pac.getCidade());
            pst.setString(10,pac.getBairro());
            pst.setString(11,pac.getRua());
            pst.setString(12,pac.getNumero());
            pst.setString(13,pac.getCep());
            pst.setString(14,pac.getComplemento());
            pst.setInt(15,pac.getCodigo());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Paciente alterado ");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"Erro "+ex);
        }
        conex.desconecta();
 } 
public BeansPacientes buscaPacientes(BeansPacientes pac){
     conex.conexao();
    
        try {
            conex.executaSql("select *from pacientes where pac_nome like'%"+pac.getPesquisa()+"%'");
            conex.rs.first();
            pac.setNome(conex.rs.getString("pac_nome"));
            pac.setNomemae(conex.rs.getString("pac_nomemae"));
            pac.setNomepai(conex.rs.getString("pac_nomepai"));
            pac.setDatnasc(conex.rs.getString("pac_nasc"));
            pac.setCpf(conex.rs.getString("pac_cpf"));
            pac.setRg(conex.rs.getString("pac_rg"));
            pac.setTelresidencial(conex.rs.getString("pac_telres"));
            pac.setTelcelular(conex.rs.getString("pac_telcel"));
            pac.setCidade(conex.rs.getString("pac_cidade"));
            pac.setBairro(conex.rs.getString("pac_bairro"));
            pac.setRua(conex.rs.getString("pac_rua"));
            pac.setNumero(conex.rs.getString("pac_num"));
            pac.setCep(conex.rs.getString("pac_cep"));
            pac.setComplemento(conex.rs.getString("pac_comp"));
            pac.setCodigo(conex.rs.getInt("pac_codigo"));
            
        } catch (SQLException ex) {
          JOptionPane.showMessageDialog(null,"Erro ao buscar Paciente ");
        }
        
        
        
    conex.desconecta();
    return pac;
 }
 
 public void Excluir(BeansPacientes mod){
     conex.conexao();
        try {
      
            PreparedStatement pst = conex.con.prepareStatement("delete from pacientes where pac_codigo=?");
            pst.setInt(1,mod.getCodigo());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Dados excluidos com sucesso !! ");
        } catch (SQLException ex) {
           JOptionPane.showMessageDialog(null,"Erro ao excluir Dados !! /n Erro "+ex);
        }
     
     
     
     conex.desconecta();
}}