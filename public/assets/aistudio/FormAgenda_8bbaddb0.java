/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package Visao;

import ModeloBeans.BeansAgenda;
import ModeloBeans.ModeloTabela;
import ModeloConnection.conexaoBD;
import ModeloDAO.DaoAgenda;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.logging.Level;
import java.util.logging.Logger;
import javax.swing.JFormattedTextField;
import javax.swing.JOptionPane;
import javax.swing.ListSelectionModel;
import java.util.Date;


/**
 *
 * @author wgmnt
 */
public class FormAgenda extends javax.swing.JFrame {
    BeansAgenda agenda = new BeansAgenda();
    
    conexaoBD conex = new conexaoBD();
     DaoAgenda age = new DaoAgenda();

    
    
    public FormAgenda() {
        initComponents();
        preencherMedico();
    }
public void preencherMedico(){
conex.conexao();
conex.executaSql("select *from medico order by nome_medico"); 
        try {
            conex.rs.first();
            jComboBoxMedAgen.removeAllItems();
            do{
                jComboBoxMedAgen.addItem(conex.rs.getString("nome_medico"));
            }while(conex.rs.next());
        } catch (SQLException ex) {
            Logger.getLogger(FormAgenda.class.getName()).log(Level.SEVERE, null, ex);
        }
    
    conex.desconecta();
}





    @SuppressWarnings("unchecked")
    // <editor-fold defaultstate="collapsed" desc="Generated Code">//GEN-BEGIN:initComponents
    private void initComponents() {

        jPanel1 = new javax.swing.JPanel();
        jLabel2 = new javax.swing.JLabel();
        jLabel3 = new javax.swing.JLabel();
        jLabel4 = new javax.swing.JLabel();
        jLabel5 = new javax.swing.JLabel();
        jTextFieldPacienteAge = new javax.swing.JTextField();
        jLabel7 = new javax.swing.JLabel();
        jComboBoxPeriodo = new javax.swing.JComboBox<>();
        jLabel8 = new javax.swing.JLabel();
        jTextFieldCpfAgen = new javax.swing.JTextField();
        jButtonBuscaPac = new javax.swing.JButton();
        jScrollPane1 = new javax.swing.JScrollPane();
        jTablePacienteAgen = new javax.swing.JTable();
        jLabel11 = new javax.swing.JLabel();
        jTextFieldMotivo = new javax.swing.JTextField();
        jButtonGravaAgen = new javax.swing.JButton();
        jButtonCancelaAgen = new javax.swing.JButton();
        jButtonAlterarAgen = new javax.swing.JButton();
        jDateChooserData = new com.toedter.calendar.JDateChooser();
        jLabel12 = new javax.swing.JLabel();
        jTextFieldCodAgen = new javax.swing.JTextField();
        jButtonBusAgen = new javax.swing.JButton();
        jLabel13 = new javax.swing.JLabel();
        jScrollPane3 = new javax.swing.JScrollPane();
        jTable1 = new javax.swing.JTable();
        jTextFieldBusAgen = new javax.swing.JTextField();
        jLabel14 = new javax.swing.JLabel();
        jTextFieldStatus = new javax.swing.JTextField();
        jComboBoxMedAgen = new javax.swing.JComboBox<>();
        jButtonNvAge = new javax.swing.JButton();
        jLabel1 = new javax.swing.JLabel();

        setDefaultCloseOperation(javax.swing.WindowConstants.DISPOSE_ON_CLOSE);

        jPanel1.setBorder(javax.swing.BorderFactory.createEtchedBorder());

        jLabel2.setText("Paciente:");

        jLabel3.setText("Medico:");

        jLabel4.setText("Data Agendamento:");

        jLabel5.setText("Motivo:");

        jLabel7.setText("Periodo:");

        jComboBoxPeriodo.setModel(new javax.swing.DefaultComboBoxModel<>(new String[] { "Manhã", "Tarde", "Noite" }));
        jComboBoxPeriodo.setEnabled(false);

        jLabel8.setText("C.P.F  Paciente:");

        jButtonBuscaPac.setText("Busca Paciente");
        jButtonBuscaPac.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonBuscaPacActionPerformed(evt);
            }
        });

        jTablePacienteAgen.setModel(new javax.swing.table.DefaultTableModel(
            new Object [][] {

            },
            new String [] {

            }
        ));
        jTablePacienteAgen.setEnabled(false);
        jTablePacienteAgen.addMouseListener(new java.awt.event.MouseAdapter() {
            public void mouseClicked(java.awt.event.MouseEvent evt) {
                jTablePacienteAgenMouseClicked(evt);
            }
        });
        jScrollPane1.setViewportView(jTablePacienteAgen);

        jLabel11.setText("Pacientes");

        jTextFieldMotivo.setEnabled(false);

        jButtonGravaAgen.setText("Gravar agendamento");
        jButtonGravaAgen.setEnabled(false);
        jButtonGravaAgen.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonGravaAgenActionPerformed(evt);
            }
        });

        jButtonCancelaAgen.setText("Cancelar agendamento");
        jButtonCancelaAgen.setEnabled(false);
        jButtonCancelaAgen.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonCancelaAgenActionPerformed(evt);
            }
        });

        jButtonAlterarAgen.setText("Alterar agendamento");
        jButtonAlterarAgen.setEnabled(false);
        jButtonAlterarAgen.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonAlterarAgenActionPerformed(evt);
            }
        });

        jDateChooserData.setEnabled(false);

        jLabel12.setText("Codigo de Agendamento");

        jTextFieldCodAgen.setEnabled(false);

        jButtonBusAgen.setText("Busca agendamento");

        jLabel13.setText("Agendamentos");

        jTable1.setModel(new javax.swing.table.DefaultTableModel(
            new Object [][] {

            },
            new String [] {

            }
        ));
        jScrollPane3.setViewportView(jTable1);

        jLabel14.setText("Status:");

        jComboBoxMedAgen.setEnabled(false);

        jButtonNvAge.setText("Novo agendamento");
        jButtonNvAge.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonNvAgeActionPerformed(evt);
            }
        });

        javax.swing.GroupLayout jPanel1Layout = new javax.swing.GroupLayout(jPanel1);
        jPanel1.setLayout(jPanel1Layout);
        jPanel1Layout.setHorizontalGroup(
            jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(jPanel1Layout.createSequentialGroup()
                .addContainerGap()
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addComponent(jLabel13)
                    .addComponent(jLabel11)
                    .addGroup(javax.swing.GroupLayout.Alignment.TRAILING, jPanel1Layout.createSequentialGroup()
                        .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.TRAILING)
                            .addGroup(jPanel1Layout.createSequentialGroup()
                                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                    .addComponent(jLabel3)
                                    .addComponent(jLabel2))
                                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                    .addGroup(jPanel1Layout.createSequentialGroup()
                                        .addComponent(jTextFieldPacienteAge, javax.swing.GroupLayout.PREFERRED_SIZE, 322, javax.swing.GroupLayout.PREFERRED_SIZE)
                                        .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                                        .addComponent(jLabel8)
                                        .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                                        .addComponent(jTextFieldCpfAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 120, javax.swing.GroupLayout.PREFERRED_SIZE)
                                        .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                                        .addComponent(jButtonBuscaPac))
                                    .addGroup(jPanel1Layout.createSequentialGroup()
                                        .addComponent(jComboBoxMedAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 180, javax.swing.GroupLayout.PREFERRED_SIZE)
                                        .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                            .addGroup(jPanel1Layout.createSequentialGroup()
                                                .addGap(74, 74, 74)
                                                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                                    .addComponent(jLabel4)
                                                    .addGroup(jPanel1Layout.createSequentialGroup()
                                                        .addComponent(jLabel7)
                                                        .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                                                        .addComponent(jComboBoxPeriodo, javax.swing.GroupLayout.PREFERRED_SIZE, 120, javax.swing.GroupLayout.PREFERRED_SIZE))))
                                            .addGroup(jPanel1Layout.createSequentialGroup()
                                                .addGap(228, 228, 228)
                                                .addComponent(jDateChooserData, javax.swing.GroupLayout.PREFERRED_SIZE, 219, javax.swing.GroupLayout.PREFERRED_SIZE))))))
                            .addGroup(javax.swing.GroupLayout.Alignment.LEADING, jPanel1Layout.createSequentialGroup()
                                .addComponent(jLabel12)
                                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                                .addComponent(jTextFieldCodAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 56, javax.swing.GroupLayout.PREFERRED_SIZE)))
                        .addGap(352, 352, 352))
                    .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.TRAILING, false)
                        .addComponent(jScrollPane3, javax.swing.GroupLayout.Alignment.LEADING)
                        .addComponent(jScrollPane1, javax.swing.GroupLayout.Alignment.LEADING)
                        .addGroup(javax.swing.GroupLayout.Alignment.LEADING, jPanel1Layout.createSequentialGroup()
                            .addComponent(jLabel5)
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addComponent(jTextFieldMotivo, javax.swing.GroupLayout.PREFERRED_SIZE, 733, javax.swing.GroupLayout.PREFERRED_SIZE))
                        .addGroup(jPanel1Layout.createSequentialGroup()
                            .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.TRAILING, false)
                                .addComponent(jButtonAlterarAgen, javax.swing.GroupLayout.DEFAULT_SIZE, 155, Short.MAX_VALUE)
                                .addComponent(jButtonNvAge, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE))
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED, javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE)
                            .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                .addComponent(jButtonGravaAgen, javax.swing.GroupLayout.Alignment.TRAILING, javax.swing.GroupLayout.PREFERRED_SIZE, 143, javax.swing.GroupLayout.PREFERRED_SIZE)
                                .addComponent(jButtonCancelaAgen, javax.swing.GroupLayout.Alignment.TRAILING))
                            .addGap(45, 45, 45)
                            .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                .addComponent(jButtonBusAgen, javax.swing.GroupLayout.Alignment.TRAILING, javax.swing.GroupLayout.PREFERRED_SIZE, 156, javax.swing.GroupLayout.PREFERRED_SIZE)
                                .addComponent(jLabel14, javax.swing.GroupLayout.Alignment.TRAILING))
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                .addComponent(jTextFieldBusAgen, javax.swing.GroupLayout.Alignment.TRAILING, javax.swing.GroupLayout.PREFERRED_SIZE, 212, javax.swing.GroupLayout.PREFERRED_SIZE)
                                .addComponent(jTextFieldStatus, javax.swing.GroupLayout.Alignment.TRAILING, javax.swing.GroupLayout.PREFERRED_SIZE, 173, javax.swing.GroupLayout.PREFERRED_SIZE))))))
        );
        jPanel1Layout.setVerticalGroup(
            jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(jPanel1Layout.createSequentialGroup()
                .addContainerGap()
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jLabel2)
                    .addComponent(jTextFieldPacienteAge, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jLabel8)
                    .addComponent(jTextFieldCpfAgen, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jButtonBuscaPac))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                        .addComponent(jLabel3)
                        .addComponent(jLabel4)
                        .addComponent(jComboBoxMedAgen, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                    .addComponent(jDateChooserData, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                        .addComponent(jLabel12)
                        .addComponent(jTextFieldCodAgen, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                    .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                        .addComponent(jLabel7)
                        .addComponent(jComboBoxPeriodo, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addGroup(jPanel1Layout.createSequentialGroup()
                        .addComponent(jLabel5)
                        .addGap(36, 36, 36))
                    .addGroup(javax.swing.GroupLayout.Alignment.TRAILING, jPanel1Layout.createSequentialGroup()
                        .addComponent(jTextFieldMotivo, javax.swing.GroupLayout.PREFERRED_SIZE, 39, javax.swing.GroupLayout.PREFERRED_SIZE)
                        .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)))
                .addComponent(jLabel11)
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addComponent(jScrollPane1, javax.swing.GroupLayout.PREFERRED_SIZE, 121, javax.swing.GroupLayout.PREFERRED_SIZE)
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addComponent(jLabel13)
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addComponent(jScrollPane3, javax.swing.GroupLayout.PREFERRED_SIZE, 84, javax.swing.GroupLayout.PREFERRED_SIZE)
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jButtonGravaAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 30, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jButtonBusAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 31, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jTextFieldBusAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 31, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jButtonNvAge, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jButtonAlterarAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 30, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jLabel14)
                    .addComponent(jTextFieldStatus, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jButtonCancelaAgen, javax.swing.GroupLayout.PREFERRED_SIZE, 30, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addGap(67, 67, 67))
        );

        jLabel1.setFont(new java.awt.Font("Tahoma", 1, 14)); // NOI18N
        jLabel1.setText("Agendamento");

        javax.swing.GroupLayout layout = new javax.swing.GroupLayout(getContentPane());
        getContentPane().setLayout(layout);
        layout.setHorizontalGroup(
            layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(layout.createSequentialGroup()
                .addContainerGap()
                .addGroup(layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addGroup(layout.createSequentialGroup()
                        .addGap(296, 296, 296)
                        .addComponent(jLabel1, javax.swing.GroupLayout.PREFERRED_SIZE, 110, javax.swing.GroupLayout.PREFERRED_SIZE)
                        .addContainerGap(javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE))
                    .addGroup(layout.createSequentialGroup()
                        .addComponent(jPanel1, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE)
                        .addContainerGap())))
        );
        layout.setVerticalGroup(
            layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(layout.createSequentialGroup()
                .addContainerGap(javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE)
                .addComponent(jLabel1)
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addComponent(jPanel1, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                .addGap(418, 418, 418))
        );

        setSize(new java.awt.Dimension(831, 627));
        setLocationRelativeTo(null);
    }// </editor-fold>//GEN-END:initComponents

    private void jButtonGravaAgenActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonGravaAgenActionPerformed
      
      agenda.setNomePac(jTextFieldPacienteAge.getText());
      agenda.setNomeMed((String) jComboBoxMedAgen.getSelectedItem());
      agenda.setDataAge( jDateChooserData.getDate());
      agenda.setPeriodo((String) jComboBoxPeriodo.getSelectedItem());
      agenda.setMotivo(jTextFieldMotivo.getText());
      agenda.setStatus("Aberto");
    
      age.Salvar(agenda);
      
      //jTextFieldNomeMedico.setText("");
      //jFormattedTextFieldCRM.setText("");
      //jTextFieldNomeMedico.setEnabled(false);
      //jComboBoxEspecialidade.setEnabled(false);
      //jFormattedTextFieldCRM.setEnabled(false);
      //jButtonSalvar.setEnabled(false);
      
       //preencherTabela("Select *from medico order by nome_medico ");
       
     //}else{
     // mod.setNomeAgen(jTextFieldPacienteAge.getText());
      //mod.setCpfAgen(jTextFieldCpfAgen.getText());
      //mod.setNomeMedAgen(jTextFieldMedAgen.getText());
      //mod.setEspAgen(jTextFieldEspMed.getText());
      //mod.setCrmAgen(Integer.parseInt (jTextFieldCrmAgen.getText()));
      //mod.setDataAgen(jDateChooserData.getDateFormatString());
      //mod.setPeriAgen((String) jComboBox2.getSelectedItem());
      //mod.setMotAgen(jTextFieldMotivo.getText());
      //agen.Editar(mod);
        
        
        //jTextFieldNomeMedico.setEnabled(false);
        //jComboBoxEspecialidade.setEnabled(false);
        //jFormattedTextFieldCRM.setEnabled(false);
        //jButtonSalvar.setEnabled(false);
        
        //preencherTabela("Select *from medico order by nome_medico ");
     

    }//GEN-LAST:event_jButtonGravaAgenActionPerformed

    private void jButtonAlterarAgenActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonAlterarAgenActionPerformed
      
    }//GEN-LAST:event_jButtonAlterarAgenActionPerformed

    private void jButtonBuscaPacActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonBuscaPacActionPerformed
        preencherTabela("select pac_codigo, pac_nome, pac_nomemae, pac_cpf, pac_rg from pacientes where pac_nome like'%"+jTextFieldPacienteAge.getText()+"%'");
    }//GEN-LAST:event_jButtonBuscaPacActionPerformed

    private void jTablePacienteAgenMouseClicked(java.awt.event.MouseEvent evt) {//GEN-FIRST:event_jTablePacienteAgenMouseClicked
       String pac_nome =""+jTablePacienteAgen.getValueAt(jTablePacienteAgen.getSelectedRow(),1);
      conex.conexao();
      conex.executaSql("select *from pacientes where pac_nome='"+ pac_nome+"'");
        try {
            conex.rs.first();
            
            jTextFieldPacienteAge.setText(conex.rs.getString("pac_nome"));
            jTextFieldCpfAgen.setText(conex.rs.getString("pac_cpf"));
            
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "erro ao selecionar dados!!\n"+ex);
            }
         
    
    }//GEN-LAST:event_jTablePacienteAgenMouseClicked

    private void jButtonNvAgeActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonNvAgeActionPerformed
            jComboBoxMedAgen.setEnabled(true);
            jComboBoxPeriodo.setEnabled(true);
            jDateChooserData.setEnabled(true);
            jTablePacienteAgen.setEnabled(true);
            jTextFieldMotivo.setEnabled(true);
            jButtonAlterarAgen.setEnabled(true);
            jButtonCancelaAgen.setEnabled(true);
            jButtonGravaAgen.setEnabled(true);
            
           preencherTabela("Select *from pacientes order by pac_nome ");
            
            
            
    }//GEN-LAST:event_jButtonNvAgeActionPerformed

    private void jButtonCancelaAgenActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonCancelaAgenActionPerformed
        jComboBoxMedAgen.setEnabled(false);
        jComboBoxPeriodo.setEnabled(false);
        jDateChooserData.setEnabled(false);
        jTablePacienteAgen.setEnabled(false);
        jTextFieldMotivo.setEnabled(false);
        jButtonAlterarAgen.setEnabled(false);
        jButtonCancelaAgen.setEnabled(false);
        jButtonGravaAgen.setEnabled(false);
    }//GEN-LAST:event_jButtonCancelaAgenActionPerformed
public void preencherTabela(String Sql){
       ArrayList dados = new ArrayList();
       String[] colunas=new String[]{"ID","Nome","Nome Mãe","CPF","RG"};
       conex.conexao();
       conex.executaSql(Sql);
       try {
         conex.rs.first();
       do{
            dados.add(new Object[]{conex.rs.getInt("pac_codigo"),conex.rs.getString("pac_nome"),conex.rs.getString("pac_nomemae"),conex.rs.getString("pac_cpf"),conex.rs.getString("pac_rg")});
       }while(conex.rs.next());        
       
       } catch (SQLException ex) {
           JOptionPane.showMessageDialog(rootPane,"Dados não localizados \n insira dados novamente");
       }
       ModeloTabela modelo =new ModeloTabela(dados, colunas);
       jTablePacienteAgen.setModel(modelo);
       jTablePacienteAgen.getColumnModel().getColumn(0).setPreferredWidth(40);
       jTablePacienteAgen.getColumnModel().getColumn(0).setResizable(false);
       jTablePacienteAgen.getColumnModel().getColumn(1).setPreferredWidth(240);
       jTablePacienteAgen.getColumnModel().getColumn(1).setResizable(false);
       jTablePacienteAgen.getColumnModel().getColumn(2).setPreferredWidth(180);
       jTablePacienteAgen.getColumnModel().getColumn(2).setResizable(false);
       jTablePacienteAgen.getColumnModel().getColumn(3).setPreferredWidth(150);
       jTablePacienteAgen.getColumnModel().getColumn(3).setResizable(false);
       jTablePacienteAgen.getColumnModel().getColumn(4).setPreferredWidth(150);
       jTablePacienteAgen.getColumnModel().getColumn(4).setResizable(false);
       jTablePacienteAgen.getTableHeader().setReorderingAllowed(false);
       jTablePacienteAgen.setAutoResizeMode(jTablePacienteAgen.AUTO_RESIZE_OFF);
       jTablePacienteAgen.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
       conex.desconecta();
}

       
   
    /**
     * @param args the command line arguments
     */
    public static void main(String args[]) {
        /* Set the Nimbus look and feel */
        //<editor-fold defaultstate="collapsed" desc=" Look and feel setting code (optional) ">
        /* If Nimbus (introduced in Java SE 6) is not available, stay with the default look and feel.
         * For details see http://download.oracle.com/javase/tutorial/uiswing/lookandfeel/plaf.html 
         */
        try {
            for (javax.swing.UIManager.LookAndFeelInfo info : javax.swing.UIManager.getInstalledLookAndFeels()) {
                if ("Nimbus".equals(info.getName())) {
                    javax.swing.UIManager.setLookAndFeel(info.getClassName());
                    break;
                }
            }
        } catch (ClassNotFoundException ex) {
            java.util.logging.Logger.getLogger(FormAgenda.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        } catch (InstantiationException ex) {
            java.util.logging.Logger.getLogger(FormAgenda.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        } catch (IllegalAccessException ex) {
            java.util.logging.Logger.getLogger(FormAgenda.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        } catch (javax.swing.UnsupportedLookAndFeelException ex) {
            java.util.logging.Logger.getLogger(FormAgenda.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        }
        //</editor-fold>

        /* Create and display the form */
        java.awt.EventQueue.invokeLater(new Runnable() {
            public void run() {
                new FormAgenda().setVisible(true);
            }
        });
    }

    // Variables declaration - do not modify//GEN-BEGIN:variables
    private javax.swing.JButton jButtonAlterarAgen;
    private javax.swing.JButton jButtonBusAgen;
    private javax.swing.JButton jButtonBuscaPac;
    private javax.swing.JButton jButtonCancelaAgen;
    private javax.swing.JButton jButtonGravaAgen;
    private javax.swing.JButton jButtonNvAge;
    private javax.swing.JComboBox<String> jComboBoxMedAgen;
    private javax.swing.JComboBox<String> jComboBoxPeriodo;
    private com.toedter.calendar.JDateChooser jDateChooserData;
    private javax.swing.JLabel jLabel1;
    private javax.swing.JLabel jLabel11;
    private javax.swing.JLabel jLabel12;
    private javax.swing.JLabel jLabel13;
    private javax.swing.JLabel jLabel14;
    private javax.swing.JLabel jLabel2;
    private javax.swing.JLabel jLabel3;
    private javax.swing.JLabel jLabel4;
    private javax.swing.JLabel jLabel5;
    private javax.swing.JLabel jLabel7;
    private javax.swing.JLabel jLabel8;
    private javax.swing.JPanel jPanel1;
    private javax.swing.JScrollPane jScrollPane1;
    private javax.swing.JScrollPane jScrollPane3;
    private javax.swing.JTable jTable1;
    private javax.swing.JTable jTablePacienteAgen;
    private javax.swing.JTextField jTextFieldBusAgen;
    private javax.swing.JTextField jTextFieldCodAgen;
    private javax.swing.JTextField jTextFieldCpfAgen;
    private javax.swing.JTextField jTextFieldMotivo;
    private javax.swing.JTextField jTextFieldPacienteAge;
    private javax.swing.JTextField jTextFieldStatus;
    // End of variables declaration//GEN-END:variables
}
