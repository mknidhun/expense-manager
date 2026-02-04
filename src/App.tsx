import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { barChartOutline, cashOutline, pieChartOutline, settingsOutline } from 'ionicons/icons';
import React, { useEffect } from 'react';
import { Redirect, Route } from 'react-router-dom';

import { runRecurringRules } from './data/recurring';
import { ensureSeeded } from './data/seed';
import BudgetsPage from './pages/BudgetsPage';
import DashboardPage from './pages/DashboardPage';
import SettingsPage from './pages/SettingsPage';
import TransactionEditPage from './pages/TransactionEditPage';
import TransactionsPage from './pages/TransactionsPage';

export default function App() {
  useEffect(() => {
    ensureSeeded()
      .then(() => runRecurringRules())
      .catch(() => {});
  }, []);

  return (
    <IonApp>
      <IonReactRouter>
        <IonTabs>
          <IonRouterOutlet>
            <Route exact path="/" render={() => <Redirect to="/dashboard" />} />
            <Route exact path="/dashboard" component={DashboardPage} />
            <Route exact path="/transactions" component={TransactionsPage} />
            <Route exact path="/budgets" component={BudgetsPage} />
            <Route exact path="/settings" component={SettingsPage} />
            <Route exact path="/tx/new" component={TransactionEditPage} />
            <Route exact path="/tx/:id" component={TransactionEditPage} />
          </IonRouterOutlet>
          <IonTabBar slot="bottom">
            <IonTabButton tab="dashboard" href="/dashboard">
              <IonIcon aria-hidden="true" icon={pieChartOutline} />
              <IonLabel>Dashboard</IonLabel>
            </IonTabButton>
            <IonTabButton tab="transactions" href="/transactions">
              <IonIcon aria-hidden="true" icon={cashOutline} />
              <IonLabel>Transactions</IonLabel>
            </IonTabButton>
            <IonTabButton tab="budgets" href="/budgets">
              <IonIcon aria-hidden="true" icon={barChartOutline} />
              <IonLabel>Budgets</IonLabel>
            </IonTabButton>
            <IonTabButton tab="settings" href="/settings">
              <IonIcon aria-hidden="true" icon={settingsOutline} />
              <IonLabel>Settings</IonLabel>
            </IonTabButton>
          </IonTabBar>
        </IonTabs>
      </IonReactRouter>
    </IonApp>
  );
}
