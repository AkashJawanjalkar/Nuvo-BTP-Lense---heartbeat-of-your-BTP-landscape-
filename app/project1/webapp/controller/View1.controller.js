sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/json/JSONModel"
], function (Controller, MessageToast, MessageBox, JSONModel) {
    "use strict";

    return Controller.extend("project1.controller.View1", {

        onInit() {


            this.getView().setModel(new JSONModel(), "usageModel");
            this.getView().setModel(new JSONModel(), "costModel");

            var today = new Date();

            // Set default value for FROM DatePicker
            this.byId("FromDatepicker").setDateValue(today);

            // Set default value for TO DatePicker
            this.byId("ToDatepicker").setDateValue(today);


            this.byId("FromDatepickercost").setDateValue(today);

            // Set default value for TO DatePicker
            this.byId("ToDatepickercost").setDateValue(today);


        },


     onAfterRendering: function () {
    const aIds = [
        "FromDatepicker",
        "ToDatepicker",
        "FromDatepickercost",
        "ToDatepickercost"
    ];

    aIds.forEach(id => {
        const oDP = this.byId(id);
        if (!oDP) return;

        // Try binding now
        this._blockTyping(oDP);

        // Also bind when DatePicker becomes visible later
        oDP.addEventDelegate({
            onAfterRendering: () => this._blockTyping(oDP)
        });
    });
},

_blockTyping: function (oDP) {
    const oInner = oDP.getDomRef("inner");
    if (!oInner) return;

    // Block typing
    oInner.onkeydown = function (evt) {
        evt.preventDefault();
    };
}


,

        _formatMonth(dateString) {
            if (!dateString) return "";
            const parts = dateString.split("-");
            return parts[0] + parts[1]; // YYYY + MM
        },

        onLoadData: async function () {





            try {
                const rawFrom = this.byId("FromDatepicker").getValue();
                const rawTo = this.byId("ToDatepicker").getValue();

                if (!rawFrom || !rawTo) {
                    MessageToast.show("Please select both From and To dates");
                    return;
                }

                const fromDate = this._formatMonth(rawFrom);
                const toDate = this._formatMonth(rawTo);

                sap.ui.core.BusyIndicator.show(0);

                const url = this.getView().getModel().sServiceUrl;
                const sUrl = url + "/fetchUsage"
                console.log("url------------->", sUrl)
                //  CALL CAP API
                const result = await $.ajax({
                    url: sUrl,
                    method: "POST",
                    contentType: "application/json",
                    data: JSON.stringify({ fromDate, toDate })


                });





                this.byId("filters").setVisible(true);
                this.byId("statCardsection").setVisible(true);


                this.byId("statCardsection").setVisible(true);
                this.byId("UsageDetails").setVisible(true);

                console.log("API Result --->", result);

                //  FIXED — API returns { content: [...] }
                const rows = result.usageData || result.content || [];

                console.log("Usage Data  : ", rows);

                const formatReportYearMonth = (yyyymm) => {
                    if (!yyyymm) return "";
                    const str = yyyymm.toString();
                    const year = str.substring(0, 4);
                    const month = str.substring(4, 6);
                    return `${month}-${year}`;
                };
                rows.forEach(item => {
                    item.ReportYearMonthFormatted = formatReportYearMonth(item.reportYearMonth);
                });




                // STAT CARD CALCULATIONS


                // 1. TOTAL USAGE
                const totalUsage = rows.reduce((sum, r) => sum + (r.usage || 0), 0);

                // 2. UNIQUE SERVICE COUNT
                const serviceCount = new Set(rows.map(r => r.serviceName)).size;

                // 3. UNIQUE SUBACCOUNT COUNT
                const subAccCount = new Set(rows.map(r => r.subaccountName)).size;

                // 4. UNIQUE SPACE COUNT
                const spaceCount = new Set(rows.map(r => r.spaceName)).size;

                // SET VALUES TO UI
                this.byId("txtTotalUsage").setText(totalUsage.toFixed(2));
                this.byId("txtServices").setText(serviceCount);
                this.byId("txtSubAccounts").setText(subAccCount);
                this.byId("txtSpaces").setText(spaceCount);

                // SHOW STAT CARDS NOW
                this.byId("statCardsection").setVisible(true);




                //  Set model
                this.getView().getModel("usageModel").setData({
                    content: rows
                });

                MessageToast.show("Usage Data Loaded Successfully");

                if (rows.length === 0) {
                    MessageToast.show("No data found");
                    return;
                }




                // ------------ FIXED FILTER DROPDOWNS -------------------

                function createFilterModel(values) {
                    const unique = [...new Set(values)];
                    // const unique = [...new Set(values.filter(x => x))]; // remove null & duplicate

                    return unique.length
                        ? new JSONModel(unique.map(v => ({ key: v, text: v })))
                        : new JSONModel([]);  // empty model if nothing found
                }

                // Global Account
                this.getView().setModel(
                    createFilterModel(rows.map(r => r.globalAccountName)),
                    "gaModel"
                );

                // Subaccount
                this.getView().setModel(
                    createFilterModel(rows.map(r => r.subaccountName)),
                    "saModel"
                );

                // Service
                this.getView().setModel(
                    createFilterModel(rows.map(r => r.serviceName)),
                    "srvModel"
                );

                // Space
                this.getView().setModel(
                    createFilterModel(rows.map(r => r.spaceName)),
                    "spcModel"
                );

                // ------------ FILTER DROPDOWNS (replace previous filter code) -------------------

                // Use the helper to apply model + visibility for each filter
                this._applyFilterControl(this.getView(), rows.map(r => r.globalAccountName), "gaModel", "cbGA", "txtGA");
                this._applyFilterControl(this.getView(), rows.map(r => r.subaccountName), "saModel", "cbSA", "txtSA");
                this._applyFilterControl(this.getView(), rows.map(r => r.serviceName), "srvModel", "cbSrv", "txtSrv");
                this._applyFilterControl(this.getView(), rows.map(r => r.spaceName), "spcModel", "cbSpc", "txtSpc");


                // Ensure the filtersection shows only when at least one filter has data
                const anyFilterVisible =
                    this.byId("cbGA").getVisible() || this.byId("txtGA").getVisible() ||
                    this.byId("cbSA").getVisible() || this.byId("txtSA").getVisible() ||
                    this.byId("cbSrv").getVisible() || this.byId("txtSrv").getVisible() ||
                    this.byId("cbSpc").getVisible() || this.byId("txtSpc").getVisible();

                this.byId("filtersection").setVisible(anyFilterVisible);

                // Always reset combobox selections if they are visible
                if (this.byId("cbGA").getVisible()) this.byId("cbGA").removeAllSelectedItems();
                if (this.byId("cbSA").getVisible()) this.byId("cbSA").removeAllSelectedItems();
                if (this.byId("cbSrv").getVisible()) this.byId("cbSrv").removeAllSelectedItems();
                if (this.byId("cbSpc").getVisible()) this.byId("cbSpc").removeAllSelectedItems();








                // ------------------------------
                //  DYNAMIC TABLE CREATION FIXED
                // ------------------------------
                // ------------------------------
                // GRID TABLE CREATION (sap.ui.table.Table)
                // ------------------------------

                const oTable = new sap.ui.table.Table({
                    visibleRowCount: 15,
                    selectionMode: "None",
                    width: "100%",
                    columnHeaderVisible: true,
                    enableColumnReordering: true,

                    alternateRowColors: true
                });

                // Set model
                oTable.setModel(this.getView().getModel("usageModel"), "usageModel");

                // Column definitions
                const fields = [
                    { key: "globalAccountName", label: "Global Account" },
                    { key: "subaccountName", label: "Subaccount" },
                    { key: "reportYearMonth", label: "Year-Month" },
                    { key: "serviceName", label: "Service" },
                    { key: "plan", label: "Plan" },
                    { key: "planName", label: "Plan Name" },
                    { key: "environmentInstanceName", label: "Environment Instance" },
                    { key: "spaceName", label: "Space" },
                    { key: "metricName", label: "Metric" },
                    { key: "usage", label: "Usage" },
                    { key: "application", label: "Application" }
                ];





                // Sort state store
                this._columnSortStates = {};

                fields.forEach(f => {

                    const col = new sap.ui.table.Column({
                        width: "200px",
                        label: new sap.m.HBox({
                            items: [
                                new sap.m.Label({ text: f.label }),
                                new sap.m.Button({

                                    type: "Transparent",
                                    class: "sapUiTinyMarginBegin",


                                    press: () => {
                                        const binding = oTable.getBinding("rows");
                                        if (!binding) return;

                                        const currentState = this._columnSortStates[f.key] || false;
                                        this._columnSortStates[f.key] = !currentState;

                                        binding.sort(new sap.ui.model.Sorter(f.key, this._columnSortStates[f.key]));
                                    }
                                })
                            ],
                            justifyContent: "SpaceBetween"
                        }),
                        template: f.key === "reportYearMonth"
                            ? new sap.m.Text({
                                text: "{usageModel>ReportYearMonthFormatted}"
                            })
                            : new sap.m.Text({
                                text: "{usageModel>" + f.key + "}"
                            }),
                        sortProperty: f.key,

                        autoResizable: true
                    });

                    oTable.addColumn(col);
                });

                // Bind rows instead of items
                oTable.bindRows("usageModel>/content");

                // Add to container
                this.byId("usageTableContainer").removeAllItems();
                this.byId("usageTableContainer").addItem(oTable);

                // Show table
                this.byId("UsageDetails").setVisible(true);

                // Update count
                this.byId("usageRecordCount").setText(`(${rows.length} records)`);

                this._loadReportingUsageChart();

                this.loadSubaccountUsagePieChart();

                this.loadMonthlyUsageTrendChart();
                this.loadSpaceDistributionChart();

            } catch (err) {
                MessageBox.error("Failed to load usage data:\n" + err.responseText);
            } finally {
                sap.ui.core.BusyIndicator.hide();
            }
        },
        onFilterChange: function () {

            const getKeys = (cbId, txtId) => {
                const cb = this.byId(cbId);
                const txt = this.byId(txtId);

                if (cb && cb.getVisible()) {
                    return cb.getSelectedKeys() || [];
                } else if (txt && txt.getVisible()) {
                    const v = txt.getText();
                    return v ? [v] : [];
                }
                return [];
            };

            const gaKeys = getKeys("cbGA", "txtGA");
            const saKeys = getKeys("cbSA", "txtSA");
            const srvKeys = getKeys("cbSrv", "txtSrv");
            const spcKeys = getKeys("cbSpc", "txtSpc");

            const filters = [];

            if (gaKeys.length)
                filters.push(new sap.ui.model.Filter(
                    gaKeys.map(k => new sap.ui.model.Filter("globalAccountName", "EQ", k)),
                    false
                ));

            if (saKeys.length)
                filters.push(new sap.ui.model.Filter(
                    saKeys.map(k => new sap.ui.model.Filter("subaccountName", "EQ", k)),
                    false
                ));

            if (srvKeys.length)
                filters.push(new sap.ui.model.Filter(
                    srvKeys.map(k => new sap.ui.model.Filter("serviceName", "EQ", k)),
                    false
                ));

            if (spcKeys.length)
                filters.push(new sap.ui.model.Filter(
                    spcKeys.map(k => new sap.ui.model.Filter("spaceName", "EQ", k)),
                    false
                ));

            // GET TABLE BINDING
            const table = this.byId("usageTableContainer").getItems()[0];
            if (!table) return;
            const binding = table.getBinding("rows");

            // APPLY FILTER OR CLEAR FILTER
            if (filters.length) {
                binding.filter(new sap.ui.model.Filter(filters, true));   // AND between fields
            } else {
                binding.filter([]);   // CLEAR FILTERS
            }

            // ----- FIX: GET FILTERED DATA (OR FULL DATA WHEN FILTER CLEARED)
            let filteredData = [];

            // WHEN FILTERS APPLIED
            if (filters.length) {

                const fullData = this.getView().getModel("usageModel").getProperty("/content");

                filteredData = fullData.filter(row => {

                    return filters.every(f => {
                        const orFilters = f.aFilters || [];

                        return orFilters.some(of => {
                            const field = of.sPath;
                            const value = of.oValue1;
                            return row[field] === value;
                        });

                    });

                });

            }

            // WHEN NO FILTER → ALWAYS RETURN FULL DATA
            else {
                filteredData = this.getView().getModel("usageModel").getProperty("/content") || [];
            }

            // this.getView().getModel("usageModel").setProperty("/filteredContent", filtere dData);


            // --- UPDATE DROPDOWNS AFTER FILTER ---
            // const updateFilterDropdown = (modelName, fieldName) => {
            //     const data = filteredData.length ? filteredData : rows;
            //     const uniqueValues = [...new Set(data.map(r => r[fieldName]))];
            //     this.getView().setModel(new JSONModel(uniqueValues.map(x => ({ key: x, text: x }))), modelName);
            // };






            this.getView().getModel("usageModel").setProperty("/filteredContent", filteredData);

            const updateFilterDropdown = (modelName, fieldName) => {
                const data = filteredData.length ? filteredData : rows;
                const uniqueValues = [...new Set(data.map(r => r[fieldName]))];
                this.getView().setModel(new JSONModel(uniqueValues.map(x => ({ key: x, text: x }))), modelName);
            };



            // Update only those dropdowns visible
            updateFilterDropdown("srvModel", "serviceName");
            updateFilterDropdown("saModel", "subaccountName");
            updateFilterDropdown("spcModel", "spaceName");



            // ---- RECALCULATE KPI CARDS ----
            const totalUsage = filteredData.reduce((s, r) => s + (r.usage || 0), 0);
            const serviceCount = new Set(filteredData.map(r => r.serviceName)).size;
            const subAccCount = new Set(filteredData.map(r => r.subaccountName)).size;
            const spaceCount = new Set(filteredData.map(r => r.spaceName)).size;

            this.byId("txtTotalUsage").setText(totalUsage.toFixed(2));
            this.byId("txtServices").setText(serviceCount);
            this.byId("txtSubAccounts").setText(subAccCount);
            this.byId("txtSpaces").setText(spaceCount);

            // ---- FIX RECORD COUNT ----
            this.byId("usageRecordCount").setText(`(${filteredData.length} records)`);
        }
        ,


        // --- PRIVATE helper: set model + visibility for one filter control
        _applyFilterControl: function (oView, values, modelName, comboBoxId, textId) {
            // unique non-empty values
            const unique = [...new Set((values || []).filter(v => v !== null && v !== undefined && v !== ""))];

            // set model for MultiComboBox (even if empty)
            oView.setModel(new JSONModel(unique.map(v => ({ key: v, text: v }))), modelName);

            const cb = oView.byId(comboBoxId);
            const txt = oView.byId(textId);

            if (!cb || !txt) return;

            if (unique.length === 0) {
                // nothing -> hide both
                cb.setVisible(false);
                txt.setVisible(false);

            } else if (unique.length === 1) {
                // single -> show text (no checkbox), hide combobox
                cb.setVisible(false);
                txt.setVisible(true);
                txt.setText(unique[0]);

            } else {
                // multiple -> show combobox, hide text
                cb.setVisible(true);
                txt.setVisible(false);
                cb.removeAllSelectedItems(); // reset selection
            }
        },




        /////////second tab///
        // onIconTabSelect: function (oEvent) {
        //     const key = oEvent.getParameter("key");

        //     if (key === "cost") {
        //         console.log("Cost Analysis tab clicked");
        //        // this.costAnalysis();  // 'this' already points to controller
        //     }
        // },






        costAnalysis: async function () {


            sap.ui.core.BusyIndicator.show();
            try {

                const rawFrom = this.byId("FromDatepickercost").getValue();
                const rawTo = this.byId("ToDatepickercost").getValue();

                if (!rawFrom || !rawTo) {
                    MessageToast.show("Please select both From and To dates");
                    return;
                }

                const fromDate = this._formatMonth(rawFrom);
                const toDate = this._formatMonth(rawTo);


                console.log("--->", fromDate);
                console.log("--->", toDate);


                sap.ui.core.BusyIndicator.show(0);

                const url = this.getView().getModel().sServiceUrl;
                const sUrl = url + "/fetchCost"


                // Fetch cost data
                const result = await $.ajax({
                    url: sUrl,
                    method: "POST",
                    contentType: "application/json",
                    data: JSON.stringify({ fromDate, toDate })
                });

                const rows = result.usageData || [];

                this.byId("costtab").setVisible(true);





                console.log("result--->", rows);

                // Bind cost data to model
                const costDataModel = new sap.ui.model.json.JSONModel({ content: rows });
                this.getView().setModel(costDataModel, "costData");



                this.getView().getModel("costData").setData({
                    original: rows,   // full data never touched
                    content: rows     // visible data (filtered)
                });



                const formatReportYearMonthcost = (yyyymm) => {
                    if (!yyyymm) return "";
                    const str = yyyymm.toString();
                    const year = str.substring(0, 4);
                    const month = str.substring(4, 6);
                    return `${month}-${year}`; // Format as MM-YYYY
                };





                const globalAccounts = [...new Set(rows.map(r => r.globalAccountName))]
                    .map(v => ({ key: v, text: v }));

                const subaccounts = [...new Set(rows.map(r => r.subaccountName))]
                    .map(v => ({ key: v, text: v }));

                const services = [...new Set(rows.map(r => r.serviceName))]
                    .map(v => ({ key: v, text: v }));

                const reportMonths = [...new Set(rows.map(r => r.reportYearMonth))]
                    .map(v => ({
                        key: v,
                        text: formatReportYearMonthcost(v)
                    }));


                // Bind models first
                this.getView().setModel(new JSONModel({ items: globalAccounts }), "globalAccountsModel");
                this.getView().setModel(new JSONModel({ items: subaccounts }), "subaccountsModel");
                this.getView().setModel(new JSONModel({ items: services }), "servicesModel");
                this.getView().setModel(new JSONModel({ items: reportMonths }), "reportMonthsModel");

                // Then show HBox
                this.byId("costtab").setVisible(true);
                this.byId("CostAnalysis").setVisible(true);






                //  NEW LINE — SET FILTER VISIBILITY
                this._updateFilterVisibility();

                // ----------------------------
                // Create dynamic table
                // ----------------------------
                // Controller-level object to track sort state for cost table
                this._costColumnSortStates = {}; // key: columnKey, value: true=asc, false=desc

                // Define fields
                const fields = [
                    { key: "globalAccountName", label: "Global Account Name" },
                    { key: "subaccountName", label: "Subaccount Name" },
                    { key: "reportYearMonth", label: "Report Year Month" },
                    { key: "serviceName", label: "Service Name" },
                    { key: "planName", label: "Plan Name" },
                    { key: "metricName", label: "Metric Name" },
                    { key: "unitPlural", label: "Unit Plural" },
                    { key: "usage", label: "Usage" },
                    { key: "currency", label: "Currency" },
                    { key: "cost", label: "Cost" },
                    { key: "quota", label: "Quota" },
                    { key: "actualUsage", label: "Actual Usage" },
                    { key: "chargedBlocks", label: "Charged Blocks" }
                ];


                const table = new sap.ui.table.Table({
                    visibleRowCount: 15,
                    selectionMode: "None",
                    width: "100%",
                    columnHeaderVisible: true,
                    enableColumnReordering: true,

                    alternateRowColors: true
                });

                // Create columns
                // Sort state store
                this._columnSortStates = {};

                fields.forEach(f => {

                    const col = new sap.ui.table.Column({
                        width: "200px",

                        // CLICKABLE LABEL FOR SORTING
                        label: new sap.m.HBox({
                            items: [
                                new sap.m.Label({
                                    text: f.label,
                                    // Make label clickable
                                    press: () => {
                                        const binding = table.getBinding("rows");
                                        if (!binding) return;

                                        // Toggle sort state
                                        const currentState = this._columnSortStates[f.key] || false;
                                        this._columnSortStates[f.key] = !currentState;

                                        // Apply sorter
                                        binding.sort(new sap.ui.model.Sorter(f.key, this._columnSortStates[f.key]));
                                    }
                                }).addStyleClass("sapMLnk"), // make it look clickable
                            ],
                            justifyContent: "SpaceBetween"
                        }),

                        template:
                            f.key === "reportYearMonth"
                                ? new sap.m.Text({
                                    text: {
                                        path: "costData>" + f.key,
                                        formatter: (v) => {
                                            if (!v) return "";
                                            const str = v.toString();
                                            return `${str.substring(4, 6)}-${str.substring(0, 4)}`;
                                        }
                                    }
                                })
                                : new sap.m.Text({ text: "{costData>" + f.key + "}" }),

                        sortProperty: f.key,
                        autoResizable: true
                    });

                    table.addColumn(col);
                });

                // Bind rows
                table.bindRows({
                    path: "costData>/content"
                });



                this.loadTopServicesByCostChart();
                this.loadCostBySubaccountChart();
                this.loadMonthlyCostTrendChart();
                this.loadCostByPlanChart();



















                // Add table to VBox
                const container = this.byId("costTableContainer");
                container.removeAllItems();
                container.addItem(table);
                // After table is added to VBox call _updateTotalCostCard
                this._updateTotalCostCard("costData");

            } catch (err) {
                MessageBox.error("Failed to load cost data:\n" + (err.responseText || err.message));
            } finally {
                sap.ui.core.BusyIndicator.hide();
            }



        }
        ,
        onFilterChangeCOST: function () {
            const oView = this.getView();
            const costDataModel = oView.getModel("costData");
            const allData = costDataModel.getProperty("/original") || [];

            function getFilterValue(mcbId, txtId) {
                const mcb = oView.byId(mcbId);
                const txt = oView.byId(txtId);

                if (mcb?.getVisible()) {
                    return mcb.getSelectedKeys();
                } else if (txt?.getVisible()) {
                    const text = txt.getText();
                    return text ? [text] : [];
                }
                return [];
            }

            const globalAccounts = getFilterValue("globalAccountFilter", "globalAccountText");
            const subaccounts = getFilterValue("subaccountFilter", "subaccountText");
            const services = getFilterValue("serviceFilter", "serviceText");
            const reportMonths = getFilterValue("reportMonthFilter", "reportMonthText");

            const filteredData = allData.filter(item => {
                return (!globalAccounts.length || globalAccounts.includes(item.globalAccountName)) &&
                    (!subaccounts.length || subaccounts.includes(item.subaccountName)) &&
                    (!services.length || services.includes(item.serviceName)) &&
                    (!reportMonths.length || reportMonths.includes(String(item.reportYearMonth)));
            });

            // -------------------------------------------------
            // UPDATE TABLE CONTENT
            // -------------------------------------------------
            costDataModel.setProperty("/content", filteredData);

            // -------------------------------------------------
            // ⭐⭐ IMPORTANT: UPDATE FILTERED CONTENT FOR DOWNLOAD ⭐⭐
            // -------------------------------------------------
            costDataModel.setProperty("/filteredContent", filteredData);

            // -------------------------------------------------
            // UPDATE KPI CARD
            // -------------------------------------------------
            this._updateTotalCostCard("costData");
        }



        ,



        _updateTotalCostCard: function (modelName = "costData") {
            const oView = this.getView();
            const model = oView.getModel(modelName);

            if (!model) {
                console.error(`❌ Model '${modelName}' not found`);
                return;
            }

            const data = model.getProperty("/content") || [];

            // 🔥 FIXED: use lowercase 'cost' field
            const totalCost = data.reduce((sum, item) => {
                const value = Number(item.cost);  // <-- FIXED
                return sum + (isNaN(value) ? 0 : value);
            }, 0);

            const recordCount = data.length;

            const formattedCost = totalCost.toLocaleString("en-US", {
                style: "currency",
                currency: "EUR"
            });

            const title = oView.byId("totalCostTitle");
            const subtitle = oView.byId("totalCostSubtitle");

            if (title) title.setText(formattedCost);
            if (subtitle) subtitle.setText(`Based on ${recordCount} records`);
        }

        ,



        onUsageAnalytics: function () {
            this.byId("usageSection").setVisible(true);
            this.byId("costSection").setVisible(false);
        },

        onCostAnalytics: function () {
            this.byId("usageSection").setVisible(false);
            this.byId("costSection").setVisible(true);
        }
        ,
        _loadReportingUsageChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("serviceUsageChart");
            const usageModel = oView.getModel("usageModel");

            if (!usageModel || !usageModel.getData().content) return;

            // Dataset
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [
                    { name: "Service", value: "{usageModel>serviceName}" }
                ],
                measures: [
                    { name: "Usage", value: "{usageModel>usage}" }
                ],
                data: { path: "usageModel>/content" }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(usageModel);

            // Feeds
            oVizFrame.removeAllFeeds();
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis",
                type: "Dimension",
                values: ["Service"]
            }));

            // 🔥 Enhanced Tooltip
            oVizFrame.setVizProperties({
                title: { text: "Top Service Usage" },

                interaction: {
                    selectability: {
                        mode: "single"
                    }
                },

                plotArea: {
                    dataLabel: { visible: true },
                    interaction: {
                        behaviorType: null
                    }
                },

                // --------------------
                // ⭐ Tooltip settings
                // --------------------
                tooltip: {
                    visible: true,
                    formatString: ["Service: {serviceName}",
                        "Usage: {usage}",
                        "Plan: {planName}",
                        "Application: {application}",
                        "Month: {reportYearMonth}"]
                }
            });

            // OPTIONAL: event on bar hover
            oVizFrame.attachEvent("renderComplete", function () {
                console.log("Chart Loaded with Tooltip Details");
            });
        }
        ,
        loadSubaccountUsagePieChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("subAccountUsageChart");
            const usageModel = oView.getModel("usageModel");

            if (!usageModel || !usageModel.getData().content) return;

            console.table(usageModel.getData().content);

            // ⭐ FIX 1: Sort data so colors apply correctly
            const aData = usageModel.getData().content;

            const order = ["Development", "QA", "Production"];

            aData.sort((a, b) => {
                return order.indexOf(a.subaccountName) - order.indexOf(b.subaccountName);
            });

            usageModel.refresh(true);

            // ⭐ FIX 2: Dataset
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [
                    { name: "Subaccount", value: "{usageModel>subaccountName}" }
                ],
                measures: [
                    { name: "Usage", value: "{usageModel>usage}" }
                ],
                data: { path: "usageModel>/content" }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(usageModel);

            oVizFrame.removeAllFeeds();
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color",
                type: "Dimension",
                values: ["Subaccount"]
            }));

            // ⭐ FIX 3: Correct Color Palette Mapping
            oVizFrame.setVizProperties({
                title: { text: "Usage by Subaccount" },
                tooltip: { visible: true },
                plotArea: {
                    dataLabel: { visible: true },
                    colorPalette: [
                        "#3498db", // Development - BLUE
                        "#f1c40f", // QA - YELLOW
                        "#2ecc71"  // Production - GREEN
                    ]
                }
            });
        }
        ,
        loadMonthlyUsageTrendChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("monthlyUsageTrendChart");
            const usageModel = oView.getModel("usageModel");

            if (!usageModel || !usageModel.getData().content) {
                console.warn("Monthly Trend: No usageModel data found");
                return;
            }

            const data = usageModel.getData().content;

            // ---- GROUP USAGE BY MONTH ----
            const monthlyMap = {};

            data.forEach(item => {
                const month = item.reportYearMonth;

                if (!monthlyMap[month]) {
                    monthlyMap[month] = 0;
                }
                monthlyMap[month] += item.usage;
            });

            // ---- CONVERT TO ARRAY ----
            const monthlyArray = Object.keys(monthlyMap)
                .sort()
                .map(m => {
                    const year = m.substring(0, 4);
                    const month = m.substring(4, 6);
                    return {
                        month: `${year}-${month}`,
                        usage: monthlyMap[m]
                    };
                });

            // ---- ASSIGN TO NEW MODEL ----
            const trendModel = new sap.ui.model.json.JSONModel({
                results: monthlyArray
            });

            // ---- CREATE DATASET ----
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{
                    name: "Month",
                    value: "{trendModel>month}"
                }],
                measures: [{
                    name: "Usage",
                    value: "{trendModel>usage}"
                }],
                data: { path: "trendModel>/results" }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(trendModel, "trendModel");

            // ---- FEEDS ----
            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis",
                type: "Dimension",
                values: ["Month"]
            }));

            // ---- PROPERTIES ----
            oVizFrame.setVizProperties({
                title: { text: "Monthly Usage Trend" },
                plotArea: {
                    dataLabel: { visible: true },
                    colorPalette: ["#007aff"]
                },
                categoryAxis: {
                    title: { visible: true },
                    label: { formatString: "YYYY-MM" }  // <-- FIX HERE
                },
                valueAxis: {
                    title: { visible: true }
                },
                tooltip: {
                    visible: true
                }
            });


            console.log("Monthly Trend Data:");
            console.table(monthlyArray);
        },
        loadSpaceDistributionChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("spaceDistributionChart");
            const usageModel = oView.getModel("usageModel");

            if (!usageModel || !usageModel.getData().content) {
                console.warn("Space Distribution: usageModel content missing");
                return;
            }

            const data = usageModel.getData().content;

            // ---- GROUP USAGE BY SPACE ----
            const spaceMap = {};

            data.forEach(item => {
                const space = item.spaceName || "Unknown";

                if (!spaceMap[space]) {
                    spaceMap[space] = 0;
                }
                spaceMap[space] += item.usage;
            });

            // ---- CONVERT INTO ARRAY ----
            const spaceArray = Object.keys(spaceMap).map(space => ({
                spaceName: space,
                usage: spaceMap[space]
            }));

            // ---- NEW MODEL ----
            const spaceModel = new sap.ui.model.json.JSONModel({
                results: spaceArray
            });

            // ---- DATASET ----
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{
                    name: "Space",
                    value: "{spaceModel>spaceName}"
                }],
                measures: [{
                    name: "Usage",
                    value: "{spaceModel>usage}"
                }],
                data: {
                    path: "spaceModel>/results"
                }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(spaceModel, "spaceModel");

            // ---- FEEDS ----
            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color",
                type: "Dimension",
                values: ["Space"]
            }));

            // ---- DONUT CHART PROPERTIES ----
            oVizFrame.setVizProperties({
                title: { text: "Space Distribution" },
                plotArea: {
                    dataLabel: {
                        visible: true,
                        type: "percentage"
                    }
                },
                legend: {
                    visible: true
                },
                tooltip: {
                    visible: true
                }
            });

            console.log("Space Distribution Data");
            console.table(spaceArray);
        },





        /////////////costcharts///
        loadTopServicesByCostChart: function () {
            const oVizFrame = this.byId("topServicesByCostChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            // Aggregate by serviceName
            const aggregated = {};

            rows.forEach(r => {
                const service = r.serviceName || "Unknown";
                if (!aggregated[service]) aggregated[service] = 0;
                aggregated[service] += parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated).map(service => ({
                ServiceName: service,
                TotalCost: aggregated[service]
            }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis", type: "Dimension", values: ["ServiceName"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "ServiceName", value: "{ServiceName}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizType("column");
            oVizFrame.setVizProperties({
                plotArea: { dataLabel: { visible: true } },
                title: { text: "Top Services by Cost" },
                legend: { visible: false }
            });
        },
        loadCostBySubaccountChart: function () {
            const oVizFrame = this.byId("costBySubaccountChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            const aggregated = {};

            rows.forEach(r => {
                const sub = r.subaccountName || "Unknown";
                if (!aggregated[sub]) aggregated[sub] = 0;
                aggregated[sub] += parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated).map(sub => ({
                SubaccountName: sub,
                TotalCost: aggregated[sub]
            }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color", type: "Dimension", values: ["SubaccountName"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "SubaccountName", value: "{SubaccountName}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizProperties({
                title: { text: "Cost by Subaccount" },
                legend: { visible: true },
                plotArea: { dataLabel: { visible: true } }
            });
        },
        loadMonthlyCostTrendChart: function () {
            const oVizFrame = this.byId("monthlyCostTrendChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            const aggregated = {};

            rows.forEach(r => {
                const ym = r.reportYearMonth || "000000";
                if (!aggregated[ym]) aggregated[ym] = 0;
                aggregated[ym] += parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated)
                .sort()
                .map(ym => ({
                    ReportYearMonth: `${ym.substring(4, 6)}-${ym.substring(0, 4)}`,
                    TotalCost: aggregated[ym]
                }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis", type: "Dimension", values: ["ReportYearMonth"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "ReportYearMonth", value: "{ReportYearMonth}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizProperties({
                title: { text: "Monthly Cost Trend" },
                plotArea: {
                    dataLabel: { visible: true },
                    window: { start: "firstDataPoint", end: "lastDataPoint" }
                }
            });
        },
        loadCostByPlanChart: function () {
            const oVizFrame = this.byId("costByPlanChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            const aggregated = {};

            rows.forEach(r => {
                const plan = r.planName || "Unknown";
                aggregated[plan] = (aggregated[plan] || 0) + parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated).map(plan => ({
                Plan: plan,
                TotalCost: aggregated[plan]
            }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color", type: "Dimension", values: ["Plan"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "Plan", value: "{Plan}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizProperties({
                title: { text: "Cost by Plan" },
                plotArea: { dataLabel: { visible: true } },
                legend: { visible: true }
            });
        },
        _updateFilterVisibility: function () {
            const oView = this.getView();

            const filterDefs = [
                { model: "globalAccountsModel", mcb: "globalAccountFilter", txt: "globalAccountText" },
                { model: "subaccountsModel", mcb: "subaccountFilter", txt: "subaccountText" },
                { model: "servicesModel", mcb: "serviceFilter", txt: "serviceText" },
                { model: "reportMonthsModel", mcb: "reportMonthFilter", txt: "reportMonthText" }
            ];

            let visibleFilterCount = 0;

            filterDefs.forEach(f => {
                const list = oView.getModel(f.model)?.getProperty("/items") || [];

                const mcb = oView.byId(f.mcb);
                const txt = oView.byId(f.txt);

                if (list.length === 0) {
                    mcb.setVisible(false);
                    txt.setVisible(false);
                }
                else if (list.length === 1) {
                    mcb.setVisible(false);
                    txt.setText(list[0].text);
                    txt.setVisible(true);
                    visibleFilterCount++;
                }
                else {
                    mcb.setVisible(true);
                    txt.setVisible(false);
                    visibleFilterCount++;
                }
            });

            oView.byId("costFilterPanel").setVisible(visibleFilterCount > 0);
        }
































        , _formatReportYearMonthForDownload: function (val) {
            if (!val) return "";
            val = val.toString();
            const year = val.substring(0, 4);
            const month = val.substring(4, 6);
            return `${month}-${year}`;  // MM-YYYY
        },




        // **************************************
        // UNIVERSAL DOWNLOAD HANDLER FOR ALL TABLES
        // **************************************
        onDownloadData: function (oEvent) {

            //  Store which button was clicked
            this._currentDownloadBtn = oEvent.getSource().getId().split("--").pop();

            //  FIX: Determine current dataset based on button, not table visibility
            if (this._currentDownloadBtn === "downloadCostBtn") {
                this._currentKey = "cost";
            } else if (this._currentDownloadBtn === "downloadUsageBtn") {
                this._currentKey = "usage";
            }

            // Create menu only once
            if (!this._downloadMenu) {
                this._downloadMenu = new sap.m.Menu({
                    items: [
                        new sap.m.MenuItem({
                            text: "Download as PDF",
                            icon: "sap-icon://pdf-attachment",
                            press: () => this._downloadFile("pdf")
                        }),
                        new sap.m.MenuItem({
                            text: "Download as Excel",
                            icon: "sap-icon://excel-attachment",
                            press: () => this._downloadFile("excel")
                        }),
                        new sap.m.MenuItem({
                            text: "Download as CSV",
                            icon: "sap-icon://attachment",
                            press: () => this._downloadFile("csv")
                        })
                    ]
                });
            }

            // Open menu
            this._downloadMenu.openBy(oEvent.getSource());
        },

        // -----------------------------------------------
        // FIXED COLUMN SETS BASED ON DOWNLOAD BUTTON ID
        // -----------------------------------------------
        _columnSets: {
            downloadCostBtn: [
                { key: "globalAccountName", label: "Global Account Name" },
                { key: "subaccountName", label: "Subaccount Name" },
                { key: "reportYearMonth", label: "Report Year Month" },
                { key: "serviceName", label: "Service Name" },
                { key: "planName", label: "Plan Name" },
                { key: "metricName", label: "Metric Name" },
                { key: "unitPlural", label: "Unit Plural" },
                { key: "usage", label: "Usage" },
                { key: "currency", label: "Currency" },
                { key: "cost", label: "Cost" },
                { key: "quota", label: "Quota" },
                { key: "actualUsage", label: "Actual Usage" },
                { key: "chargedBlocks", label: "Charged Blocks" }
            ],

            downloadUsageBtn: [
                { key: "globalAccountName", label: "Global Account" },
                { key: "subaccountName", label: "Subaccount" },
                { key: "ReportYearMonthFormatted", label: "Year-Month" },
                { key: "serviceName", label: "Service" },
                { key: "plan", label: "Plan" },
                { key: "planName", label: "Plan Name" },
                { key: "environmentInstanceName", label: "Environment Instance" },
                { key: "spaceName", label: "Space" },
                { key: "metricName", label: "Metric" },
                { key: "usage", label: "Usage" },
                { key: "application", label: "Application" }
            ]
        },


        _getCurrentTableData: function () {
            let data = [];

            if (this._currentKey === "usage") {
                const oModel = this.getView().getModel("usageModel");
                data = oModel?.getProperty("/filteredContent") || oModel?.getProperty("/content") || [];
            } else if (this._currentKey === "cost") {
                const oModel = this.getView().getModel("costData");
                data = oModel?.getProperty("/filteredContent") || oModel?.getProperty("/content") || [];
            }

            return Array.isArray(data) ? data : [];
        },

        // _downloadFile: function (sType) {

        //     // get column set based on button id
        //     const fields = this._columnSets[this._currentDownloadBtn];

        //     if (!fields) {
        //         sap.m.MessageToast.show("No column mapping for this button");
        //         return;
        //     }

        //     // build mapping for CSV / Excel / PDF
        //     this._columnMapping = {};
        //     this._ignoredColumns = [];

        //     fields.forEach(f => {
        //         this._columnMapping[f.key] = f.label;
        //     });

        //     //  FIX: ALWAYS USE FILTERED DATA IF EXISTS
        //     const aData = (this._currentFilteredRows && this._currentFilteredRows.length)
        //         ? this._currentFilteredRows
        //         : this._getCurrentTableData();

        //     if (!aData || aData.length === 0) {
        //         sap.m.MessageToast.show("No data to download");
        //         return;
        //     }

        //     const sTitle = this._currentDownloadBtn === "downloadCostBtn"
        //         ? "Cost Report"
        //         : "Usage Report";

        //     switch (sType) {
        //         case "csv": this._exportCSV(aData, sTitle); break;
        //         case "excel": this._exportExcel(aData, sTitle); break;
        //         case "pdf": this._exportPDF(aData, sTitle); break;
        //     }
        // }
        // ,


        _downloadFile: function (sType) {

            // get column set based on button id
            const fields = this._columnSets[this._currentDownloadBtn];

            if (!fields) {
                sap.m.MessageToast.show("No column mapping for this button");
                return;
            }

            // build mapping for CSV / Excel / PDF
            this._columnMapping = {};
            this._ignoredColumns = [];

            fields.forEach(f => {
                this._columnMapping[f.key] = f.label;
            });

            //  Always use filtered data if available
            const aData = (this._currentFilteredRows && this._currentFilteredRows.length)
                ? this._currentFilteredRows
                : this._getCurrentTableData();

            if (!aData || aData.length === 0) {
                sap.m.MessageToast.show("No data to download");
                return;
            }

            // -------------------------------------------
            //  VERY IMPORTANT — FORMAT REPORT YEAR MONTH
            // -------------------------------------------
            const exportData = aData.map(row => {
                const newRow = { ...row };

                if (newRow.reportYearMonth) {
                    newRow.reportYearMonth =
                        this._formatReportYearMonthForDownload(newRow.reportYearMonth);
                }

                return newRow;
            });
            // -------------------------------------------


            const sTitle = this._currentDownloadBtn === "downloadCostBtn"
                ? "Cost Report"
                : "Usage Report";

            switch (sType) {
                case "csv": this._exportCSV(exportData, sTitle); break;
                case "excel": this._exportExcel(exportData, sTitle); break;
                case "pdf": this._exportPDF(exportData, sTitle); break;
            }
        }
        ,


        _exportCSV: function (aData, sTitle) {
            if (!aData || aData.length === 0) return;

            const aCols = Object.keys(this._columnMapping);   // Only fields you defined

            const headers = aCols.map(col => this._columnMapping?.[col] || col);
            let sCsv = headers.join(",") + "\n";

            aData.forEach(row => {
                const values = aCols.map(col => row[col] ?? "");
                sCsv += values.join(",") + "\n";
            });

            const blob = new Blob([sCsv], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = sTitle + ".csv";
            link.click();
        },

        _exportExcel: function (aData, sTitle) {
            if (!aData || aData.length === 0) return;

            const aCols = Object.keys(this._columnMapping);   // Only fields you defined

            let sExcel = "<table border='1'><tr>";
            aCols.forEach(col => sExcel += "<th>" + (this._columnMapping?.[col] || col) + "</th>");
            sExcel += "</tr>";

            aData.forEach(row => {
                sExcel += "<tr>";
                aCols.forEach(col => sExcel += "<td>" + (row[col] ?? "") + "</td>");
                sExcel += "</tr>";
            });
            sExcel += "</table>";

            const blob = new Blob([sExcel], { type: "application/vnd.ms-excel" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = sTitle + ".xls";
            link.click();
        },

        _exportPDF: function (aData, sTitle) {
            if (!aData || aData.length === 0) return;

            const esc = str => str == null ? "" : String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            const aCols = Object.keys(this._columnMapping);   // Only fields you defined

            const sLogo = sap.ui.require.toUrl("project2/img/Viatrislogo.jpeg");
            const sBg = sap.ui.require.toUrl("project2/img/background_img_pdf.jpg");

            let sTable = "<table><thead><tr>";
            aCols.forEach(col => sTable += "<th>" + (this._columnMapping?.[col] || col) + "</th>");
            sTable += "</tr></thead><tbody>";

            aData.forEach(row => {
                sTable += "<tr>";
                aCols.forEach(col => sTable += "<td>" + (esc(row[col])) + "</td>");
                sTable += "</tr>";
            });
            sTable += "</tbody></table>";

            const sStyle = `
        <style>
            @page { size: A4 portrait; margin: 0; }
            body { margin:20px; padding:10px; background-image:url('${sBg}'); background-size:cover; background-repeat:no-repeat; -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
            table { width:100%; border-collapse:collapse; }
            th, td { border:1px solid #000; padding:6px; background:transparent; color:#000; }
            thead th { background:#444; color:#fff; }
            .header { display:flex; justify-content:space-between; }
            .footer { position:fixed; bottom:0; width:100%; text-align:right; padding:5px 20px; background:white; }
        </style>
    `;

            const sHeader = `<div class="header"><h2>${esc(sTitle)}</h2><img src="${sLogo}" style="height:80px;"></div>`;
            const now = new Date().toLocaleString();
            const createdBy = this.getView().getModel("viewState")?.getProperty("/sGenerateUser") || "-";
            const sFooter = `<div class="footer">Created By: ${esc(createdBy)} — ${now}</div>`;

            const fullHtml = "<html><head>" + sStyle + "</head><body>" + sHeader + sTable + sFooter + "</body></html>";

            const iframe = document.createElement("iframe");
            iframe.style.position = "fixed";
            iframe.style.width = "0";
            iframe.style.height = "0";
            iframe.style.border = "0";
            document.body.appendChild(iframe);

            iframe.contentDocument.write(fullHtml);
            iframe.contentDocument.close();

            setTimeout(() => {
                iframe.contentWindow.print();
                setTimeout(() => document.body.removeChild(iframe), 1500);
            }, 600);
        }




    });
});
